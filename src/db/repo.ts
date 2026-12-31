import { and, count, asc, desc, eq, gte, ilike, inArray, isNotNull, isNull, lte, or, sql } from "drizzle-orm";
import { createHash, randomInt, randomUUID } from "crypto";
import { db } from "./index";
import {
  adminAuditLog as adminAuditLogTable,
  activity as activityTable,
  appSettings as appSettingsTable,
  bookingInterests as bookingInterestsTable,
  bookingTimeline as bookingTimelineTable,
  bookings as bookingsTable,
  campaigns as campaignsTable,
  complaints as complaintsTable,
  coupons as couponsTable,
  customers as customersTable,
  eventRegistrations as eventRegistrationsTable,
  events as eventsTable,
  exercises as exercisesTable,
  workoutAssignments as workoutAssignmentsTable,
  workoutErrors as workoutErrorsTable,
  workoutItems as workoutItemsTable,
  workoutPlanTemplates as workoutPlanTemplatesTable,
  workoutPlanItems as workoutPlanItemsTable,
  galleryItems as galleryItemsTable,
  likes as likesTable,
  offers as offersTable,
  orders as ordersTable,
  posts as postsTable,
  products as productsTable,
  reviews as reviewsTable,
  serviceMode,
  services as servicesTable,
  sessionEvents as sessionEventsTable,
  trainerApplications as trainerApplicationsTable,
  trainers as trainersTable,
  whatsappClicks as whatsappClicksTable,
  whatsappReports as whatsappReportsTable,
  whatsappTemplates as whatsappTemplatesTable,
} from "./schema";
import { BUSINESS, COUPONS, SERVICE_CATEGORIES, type Service as CatalogService } from "@/lib/data";
import {
  DEFAULT_WHATSAPP_SETTINGS,
  WHATSAPP_SETTINGS_KEY,
  normalizeWhatsAppNumber,
  type WhatsAppSettings,
  type WhatsAppSubscriber,
} from "@/lib/whatsapp";
import { hashPassword, verifyPassword } from "@/lib/api-server";
import { normalizeArea } from "@/lib/validation";

/* ---------------------------------- helpers ---------------------------------- */

/** Append-only admin audit trail (access changes, payouts, decisions). */
export async function logAdminAction(input: {
  actorClerkId?: string | null;
  actorEmail?: string | null;
  action: string;
  target?: string | null;
  detail?: string | null;
}) {
  try {
    await db.insert(adminAuditLogTable).values({
      actorClerkId: input.actorClerkId ?? null,
      actorEmail: input.actorEmail ?? null,
      action: input.action,
      target: input.target ?? null,
      detail: input.detail ?? null,
    });
  } catch {
    // Audit logging must never break the underlying admin action.
  }
}

/** Completed-jobs count + average rating per trainer (uuid-keyed). */
function trainerStats(
  bookings: { id: string; trainerId: string | null; status: string | null }[],
  reviews: { bookingId: string; rating: number }[],
) {
  const done = new Map<string, number>();
  const bookingTrainer = new Map<string, string>();
  for (const b of bookings) {
    if (!b.trainerId) continue;
    bookingTrainer.set(b.id, b.trainerId);
    if (b.status === "departed" || b.status === "completed") {
      done.set(b.trainerId, (done.get(b.trainerId) ?? 0) + 1);
    }
  }
  const ratingSum = new Map<string, number>();
  const ratingCount = new Map<string, number>();
  for (const r of reviews) {
    const tid = bookingTrainer.get(r.bookingId);
    if (!tid) continue;
    ratingSum.set(tid, (ratingSum.get(tid) ?? 0) + r.rating);
    ratingCount.set(tid, (ratingCount.get(tid) ?? 0) + 1);
  }
  return (trainerUuid: string) => {
    const c = ratingCount.get(trainerUuid) ?? 0;
    return {
      jobsDone: done.get(trainerUuid) ?? 0,
      reviews: c,
      rating: c ? Math.round(((ratingSum.get(trainerUuid) ?? 0) / c) * 10) / 10 : undefined as number | undefined,
    };
  };
}

const now = () => Date.now();
const ts = (d: Date | null | undefined) => (d ? new Date(d).getTime() : undefined);
const fromTs = (n: number | null | undefined) => (n ? new Date(n) : null);
const RUB = (paise: number) => paise / 100;
const PAISE = (rupees: number) => Math.round(rupees * 100);
const normPhone = (p: string) => "+91 " + p.replace(/\D/g, "").slice(-10);

/* ---------------------------------- Public reviews (trust surface) ---------------------------------- */

export interface PublicReviewItem {
  id: string;
  serviceSlug: string;
  serviceName: string;
  rating: number;
  text: string | null;
  at?: string;
  customerImageUrl?: string;
  videoUrl?: string;
  displayName?: string;
  isFeatured?: boolean;
}

export interface PublicReviewsBundle {
  overall: { count: number; avg: number };
  byService: Record<string, { count: number; avg: number }>;
  items: PublicReviewItem[];
  sessionsDelivered: number;
  trainerCount: number;
}

/** Public review aggregates for the marketing site (no PII — names/phones stripped). */
export async function listPublicReviews(opts: { featuredOnly?: boolean } = {}): Promise<PublicReviewsBundle> {
  const rows = await db
    .select({
      id: reviewsTable.id,
      rating: reviewsTable.rating,
      text: reviewsTable.text,
      createdAt: reviewsTable.createdAt,
      serviceId: bookingsTable.serviceId,
      customerImageUrl: reviewsTable.customerImageUrl,
      videoUrl: reviewsTable.videoUrl,
      isFeatured: reviewsTable.isFeatured,
      displayName: reviewsTable.displayName,
    })
    .from(reviewsTable)
    .innerJoin(bookingsTable, eq(reviewsTable.bookingId, bookingsTable.id));

  const svcIds = [...new Set(rows.map((r) => r.serviceId))];
  const svcs = svcIds.length
    ? await db.select({ id: servicesTable.id, slug: servicesTable.slug, name: servicesTable.name }).from(servicesTable).where(inArray(servicesTable.id, svcIds))
    : [];
  const svcMap = new Map(svcs.map((s) => [s.id, s]));

  let items: PublicReviewItem[] = rows
    .map((r) => ({
      id: r.id,
      serviceSlug: svcMap.get(r.serviceId)?.slug ?? r.serviceId,
      serviceName: svcMap.get(r.serviceId)?.name ?? "Service",
      rating: r.rating,
      text: r.text ?? "",
      at: r.createdAt ? r.createdAt.toISOString() : undefined,
      customerImageUrl: r.customerImageUrl ?? undefined,
      videoUrl: r.videoUrl ?? undefined,
      displayName: r.displayName ?? undefined,
      isFeatured: r.isFeatured ?? false,
    }))
    .sort((a, b) => (b.at ?? "").localeCompare(a.at ?? ""));

  if (opts.featuredOnly) {
    items = items.filter((i) => i.isFeatured);
  }

  const count = items.length;
  const avg = count ? Number((items.reduce((s, i) => s + i.rating, 0) / count).toFixed(1)) : 0;

  const byService: Record<string, { count: number; avg: number }> = {};
  for (const i of items) {
    const cur = byService[i.serviceSlug] ?? { count: 0, avg: 0 };
    cur.count += 1;
    cur.avg = Number(((cur.avg * (cur.count - 1) + i.rating) / cur.count).toFixed(1));
    byService[i.serviceSlug] = cur;
  }

  const deliveredRows = await db.select({ status: bookingsTable.status }).from(bookingsTable);
  const sessionsDelivered = deliveredRows.filter((b) => b.status === "completed" || b.status === "departed").length;

  const trainerRows = await db.select({ id: trainersTable.id }).from(trainersTable);

  return { overall: { count, avg }, byService, items, sessionsDelivered, trainerCount: trainerRows.length };
}

/* ---------------------------------- OTP ---------------------------------- */

const OTP_TTL_MS = 30 * 60 * 1000;

export function hashOtp(otp: string): string {
  return createHash("sha256").update(otp).digest("hex");
}

/** Legacy plaintext values are accepted; new bookings store hash only (otp is null). */
export function otpMatches(b: { otpHash: string | null; otp?: string | null }, otp: string): boolean {
  // Back-compat: legacy bookings may store plaintext OTP; new bookings store hash only.
  if (b.otp && b.otp === otp) return true;
  return b.otpHash === hashOtp(otp);
}

/* ------------------------- session-end hardening ------------------------- */

/** A session completed before this fraction of its planned duration is
 *  accepted (the customer may legitimately cut a session short) but its
 *  payout is held for owner review / customer confirmation. */
export const SHORT_SESSION_RATIO = 0.8;
/** End OTP stays valid this long past the planned end (extensions push it). */
export const END_OTP_GRACE_MS = 30 * 60 * 1000;
/** Unconfirmed departed sessions become payout-eligible after this window
 *  (unless held/disputed) so a silent customer cannot block pay forever. */
export const PAYOUT_CONFIRM_WINDOW_MS = 24 * 60 * 60 * 1000;

export function mintOtpCode(exclude?: string | null): string {
  let code = String(randomInt(1000, 10000));
  while (code === exclude) code = String(randomInt(1000, 10000));
  return code;
}

/** Mint the separate end-of-session OTP for a starting session. It must
 *  differ from the arrival OTP the trainer already heard at the door. */
export function issueEndOtpPatch(b: { otp?: string | null; durationMin: number }, now = new Date()) {
  const plain = mintOtpCode(b.otp);
  return {
    endOtp: plain,
    endOtpHash: hashOtp(plain),
    endOtpExpiresAt: new Date(now.getTime() + (b.durationMin || 60) * 60 * 1000 + END_OTP_GRACE_MS),
  };
}

export function endOtpMatches(
  b: { endOtpHash: string | null; endOtp?: string | null; endOtpExpiresAt?: Date | null },
  otp: string,
): boolean {
  if (!b.endOtpHash && !b.endOtp) return false;
  if (b.endOtpExpiresAt && new Date(b.endOtpExpiresAt).getTime() < Date.now()) return false;
  if (b.endOtp && b.endOtp === otp) return true;
  return b.endOtpHash === hashOtp(otp);
}

/** Elapsed minutes vs planned for a started/completed booking. */
export function sessionElapsedRatio(
  b: { startedAt?: Date | null; completedAt?: Date | null; durationMin: number },
  at: Date = new Date(),
): { elapsedMin: number; plannedMin: number; ratio: number } {
  const plannedMin = b.durationMin || 60;
  const start = b.startedAt ? new Date(b.startedAt).getTime() : 0;
  const end = b.completedAt ? new Date(b.completedAt).getTime() : at.getTime();
  const elapsedMin = start ? Math.max(0, (end - start) / 60000) : 0;
  return { elapsedMin, plannedMin, ratio: plannedMin ? elapsedMin / plannedMin : 0 };
}

/* ---------------------------------- services ---------------------------------- */

export async function listServices() {
  return db.select().from(servicesTable).where(eq(servicesTable.active, true));
}

/**
 * Active DB catalogue mapped to the public `Service` shape (lib/data).
 * Single mapping used by homepage / booking / service-detail / pricing /
 * sitemap so admin active toggles control every public surface.
 * Returns [] on DB error/empty — callers fall back to the static catalogue.
 */
export async function listCatalogServices(): Promise<CatalogService[]> {
  try {
    const rows = await listServices();
    return rows.map((s) => ({
      id: s.slug,
      name: s.name,
      category: (SERVICE_CATEGORIES as string[]).includes(s.category)
        ? (s.category as CatalogService["category"])
        : ("Therapy" as CatalogService["category"]),
      tagline: s.tagline,
      emoji: s.emoji || "🌿",
      price: s.pricePaise / 100,
      duration: s.durationMin,
      modes: s.modes as CatalogService["modes"],
      image: s.imageUrl || "/images/services/placeholder.jpg",
      description: s.description,
      includes: s.includes ?? [],
      benefits: s.benefits ?? [],
      checklist: s.checklist ?? [],
      badge: s.badge ?? undefined,
      isOffer: s.isOffer ?? false,
    }));
  } catch {
    return [];
  }
}

/** Every service including inactive ones — admin only. */
export async function listAllServices() {
  return db.select().from(servicesTable).orderBy(asc(servicesTable.name));
}

export async function createService(input: {
  slug: string;
  name: string;
  tagline: string;
  emoji: string;
  pricePaise: number;
  durationMin: number;
  modes: string[];
  imageUrl: string;
  description: string;
  includes: string[];
  benefits: string[];
  checklist: string[];
  badge?: string | null;
  category?: string;
  isOffer?: boolean;
  active?: boolean;
}) {
  const [row] = await db.insert(servicesTable).values({
    slug: input.slug,
    name: input.name,
    tagline: input.tagline,
    emoji: input.emoji,
    pricePaise: input.pricePaise,
    durationMin: input.durationMin,
    modes: input.modes as ("home" | "centre" | "hospital")[],
    imageUrl: input.imageUrl,
    description: input.description,
    includes: input.includes,
    benefits: input.benefits,
    checklist: input.checklist,
    badge: input.badge ?? null,
    category: input.category ?? "Therapy",
    isOffer: input.isOffer ?? false,
    active: input.active ?? true,
    updatedAt: new Date(),
  }).returning();
  return row;
}

export async function updateService(id: string, patch: {
  name?: string;
  tagline?: string;
  emoji?: string;
  pricePaise?: number;
  durationMin?: number;
  modes?: string[];
  imageUrl?: string | null;
  description?: string;
  includes?: string[];
  benefits?: string[];
  checklist?: string[];
  badge?: string | null;
  category?: string;
  isOffer?: boolean;
  active?: boolean;
}) {
  const values: Record<string, unknown> = {};
  if (patch.name !== undefined) values.name = patch.name;
  if (patch.tagline !== undefined) values.tagline = patch.tagline;
  if (patch.emoji !== undefined) values.emoji = patch.emoji;
  if (patch.pricePaise !== undefined) values.pricePaise = patch.pricePaise;
  if (patch.durationMin !== undefined) values.durationMin = patch.durationMin;
  if (patch.modes !== undefined) values.modes = patch.modes as ("home" | "centre" | "hospital")[];
  if (patch.imageUrl !== undefined) values.imageUrl = patch.imageUrl ?? "";
  if (patch.description !== undefined) values.description = patch.description;
  if (patch.includes !== undefined) values.includes = patch.includes;
  if (patch.benefits !== undefined) values.benefits = patch.benefits;
  if (patch.checklist !== undefined) values.checklist = patch.checklist;
  if (patch.badge !== undefined) values.badge = patch.badge;
  if (patch.category !== undefined) values.category = patch.category;
  if (patch.isOffer !== undefined) values.isOffer = patch.isOffer;
  if (patch.active !== undefined) values.active = patch.active;
  values.updatedAt = new Date();

  const [row] = await db.update(servicesTable).set(values).where(eq(servicesTable.id, id)).returning();
  if (!row) throw new Error("not_found");
  return row;
}

export async function setServiceActive(id: string, active: boolean) {
  const [row] = await db.update(servicesTable).set({ active, updatedAt: new Date() }).where(eq(servicesTable.id, id)).returning();
  if (!row) throw new Error("not_found");
  return row;
}

export async function setServiceOffer(id: string, isOffer: boolean) {
  const [row] = await db.update(servicesTable).set({ isOffer, updatedAt: new Date() }).where(eq(servicesTable.id, id)).returning();
  if (!row) throw new Error("not_found");
  return row;
}

export async function listTrainers() {
  return db.select().from(trainersTable);
}

export async function listEvents() {
  return db.select().from(eventsTable).where(eq(eventsTable.active, true));
}

export async function createEvent(input: {
  name: string;
  type: string;
  feePaise: number;
  date: string;
  deadline: string;
  venue: string;
  maxParticipants: number;
  imageUrl?: string;
  description?: string;
  categories?: string[];
  highlights?: string[];
}) {
  const base = input.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48) || "event";
  const existing = await db.select({ slug: eventsTable.slug }).from(eventsTable);
  const slugs = new Set(existing.map((e) => e.slug));
  let slug = base;
  let i = 2;
  while (slugs.has(slug)) slug = `${base}-${i++}`;
  const [row] = await db.insert(eventsTable).values({
    slug,
    name: input.name,
    type: input.type as typeof eventsTable.$inferInsert["type"],
    feePaise: input.feePaise,
    date: input.date,
    deadline: input.deadline,
    venue: input.venue,
    maxParticipants: input.maxParticipants,
    imageUrl: input.imageUrl ?? null,
    description: input.description ?? null,
    categories: input.categories ?? [],
    highlights: input.highlights ?? [],
    active: true,
  }).returning();
  return row;
}

export async function listProducts() {
  return db.select().from(productsTable).where(eq(productsTable.active, true));
}

export interface PublicProduct {
  id: string;
  name: string;
  category: string;
  pricePaise: number;
  mrpPaise: number;
  emoji: string;
  imageUrl?: string;
  stock: number;
  tint?: string;
  blurb?: string;
}

export async function listPublicProducts(): Promise<PublicProduct[]> {
  const rows = await db.select().from(productsTable).where(eq(productsTable.active, true));
  return rows.map((p) => ({
    id: p.slug ?? p.id,
    name: p.name,
    category: p.category,
    pricePaise: p.pricePaise,
    mrpPaise: p.mrpPaise,
    emoji: p.emoji ?? "",
    imageUrl: p.imageUrl ?? undefined,
    stock: p.stock ?? 0,
    tint: p.tint ?? undefined,
    blurb: p.blurb ?? undefined,
  }));
}

export async function updateProduct(id: string, patch: {
  name?: string;
  category?: string;
  pricePaise?: number;
  mrpPaise?: number;
  emoji?: string;
  imageUrl?: string | null;
  stock?: number;
  blurb?: string | null;
  active?: boolean;
}) {
  const [row] = await db.update(productsTable).set(patch).where(eq(productsTable.id, id)).returning();
  if (!row) throw new Error("not_found");
  return row;
}

export async function createProduct(input: {
  name: string;
  category: string;
  pricePaise: number;
  mrpPaise: number;
  emoji?: string;
  imageUrl?: string;
  stock?: number;
  blurb?: string;
}) {
  const base = input.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48) || "product";
  const existing = await db.select({ slug: productsTable.slug }).from(productsTable);
  const slugs = new Set(existing.map((p) => p.slug));
  let slug = base;
  let i = 2;
  while (slugs.has(slug)) slug = `${base}-${i++}`;
  const [row] = await db.insert(productsTable).values({
    slug,
    name: input.name,
    category: input.category,
    pricePaise: input.pricePaise,
    mrpPaise: input.mrpPaise,
    emoji: input.emoji ?? "",
    imageUrl: input.imageUrl ?? null,
    stock: input.stock ?? 0,
    blurb: input.blurb ?? null,
  }).returning();
  return row;
}

export async function updateProductStock(id: string, stock: number) {
  const [row] = await db.update(productsTable).set({ stock }).where(eq(productsTable.id, id)).returning();
  if (!row) throw new Error("not_found");
  return row;
}

export async function listCoupons() {
  return db.select().from(couponsTable);
}

/* ---------------------------------- customers ---------------------------------- */

export async function getOrCreateCustomer(input: { name: string; phone: string; area: string; address: string; whatsappOptIn?: boolean }) {
  const e164 = "+91" + input.phone.replace(/\D/g, "").slice(-10);
  const existing = await db.select().from(customersTable).where(eq(customersTable.phoneE164, e164)).limit(1);
  if (existing[0]) {
    // Record WhatsApp consent the first time a customer opts in; never
    // clear it just because a later booking left the box unticked.
    if (input.whatsappOptIn && !existing[0].whatsappOptIn) {
      const [updated] = await db.update(customersTable)
        .set({ whatsappOptIn: true, whatsappOptInAt: new Date() })
        .where(eq(customersTable.id, existing[0].id))
        .returning();
      if (updated) return updated;
    }
    return existing[0];
  }
  const [created] = await db.insert(customersTable).values({
    name: input.name,
    phoneE164: e164,
    area: input.area,
    address: input.address,
    whatsappOptIn: input.whatsappOptIn ?? false,
    whatsappOptInAt: input.whatsappOptIn ? new Date() : null,
  }).returning();
  return created;
}

export async function createCustomer(input: { name: string; phone: string; area?: string; address?: string }) {
  const e164 = "+91" + input.phone.replace(/\D/g, "").slice(-10);
  const existing = await db.select().from(customersTable).where(eq(customersTable.phoneE164, e164)).limit(1);
  if (existing[0]) throw new Error("customer_exists");
  const code = await nextCustomerCode();
  const [created] = await db.insert(customersTable).values({
    code,
    name: input.name,
    phoneE164: e164,
    area: input.area ?? null,
    address: input.address ?? null,
  }).returning();
  return created;
}

export async function nextCustomerCode() {
  const rows = await db.select({ code: customersTable.code }).from(customersTable).where(sql`${customersTable.code} is not null`);
  let max = 100;
  for (const r of rows) {
    const n = parseInt((r.code ?? "").replace("C-", ""), 10);
    if (!isNaN(n) && n > max) max = n;
  }
  return `C-${max + 1}`;
}

/* ---------------------------------- bookings ---------------------------------- */

export async function nextBookingNo() {
  const rows = await db.select({ no: bookingsTable.bookingNo }).from(bookingsTable);
  let max = 1000;
  for (const r of rows) {
    const n = parseInt(r.no.replace("JK-", ""), 10);
    if (!isNaN(n) && n > max) max = n;
  }
  return `JK-${max + 1}`;
}

/** Retry once on unique-violation (23505) — e.g. concurrent generated codes. */
async function runWithNewCode<T>(fn: () => Promise<T>): Promise<T> {
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      return await fn();
    } catch (e) {
      if (attempt < 4 && (e as { code?: string })?.code === "23505") continue;
      throw e;
    }
  }
  throw new Error("internal_error");
}

/* Enum labels added by drizzle/0022 (pending_verification /
 * pending_owner_verification) are probed at runtime so code deploys safely
 * before the additive migration is applied: fall back to the legacy label
 * ("new" / "pending") when the DB enum does not have the value yet. */
const enumLabelCache = new Map<string, boolean>();
async function enumLabelExists(typeName: string, label: string): Promise<boolean> {
  const key = `${typeName}:${label}`;
  const cached = enumLabelCache.get(key);
  if (cached !== undefined) return cached;
  try {
    const rows = await db.execute(sql`
      SELECT 1 FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid
      WHERE t.typname = ${typeName} AND e.enumlabel = ${label} LIMIT 1`);
    const exists = (rows as unknown as { rowCount?: number }).rowCount !== 0 && (rows as unknown as { rows?: unknown[] }).rows?.length !== 0;
    enumLabelCache.set(key, exists);
    return exists;
  } catch {
    return false;
  }
}

/** Current IST wall-clock (bookings are stored in IST) as YYYY-MM-DD + minutes. */
function istNow(now = new Date()) {
  const ist = new Date(now.getTime() + (5 * 60 + 30) * 60 * 1000);
  const p = (n: number) => String(n).padStart(2, "0");
  return {
    date: `${ist.getUTCFullYear()}-${p(ist.getUTCMonth() + 1)}-${p(ist.getUTCDate())}`,
    minutes: ist.getUTCHours() * 60 + ist.getUTCMinutes(),
  };
}

/** Same-day slots must start at least this many minutes from now (server clock, IST). */
const SAME_DAY_MIN_LEAD_MINUTES = 60;

export async function createBooking(input: {
  serviceSlug: string;
  mode: string;
  date: string;
  time: string;
  name: string;
  phone: string;
  address?: string;
  area?: string;
  therapistPref?: string;
  sameDay?: boolean;
  notes?: string;
  painAreas?: string[];
  coupon?: string;
  payOnline?: boolean;
  whatsappOptIn?: boolean;
  /** Customer accepted Terms & Privacy at checkout (validated by the API schema). */
  acceptedTerms?: boolean;
  termsVersion?: string;
  termsIp?: string;
  termsUserAgent?: string;
  privacyVersion?: string;
  /** Origin channel. WhatsApp bookings land in pending verification — never auto-confirmed. */
  source?: "website" | "whatsapp" | "phone";
  /** Actor for the owner-only same-day cutoff override + audit trail. */
  actor?: { id: string; email?: string | null; role?: string | null } | null;
  sameDayOverride?: boolean;
}) {
  const svc = (await db.select().from(servicesTable).where(eq(servicesTable.slug, input.serviceSlug)).limit(1))[0];
  if (!svc) throw new Error("service_not_found");
  if (!svc.active) throw new Error("conflict");
  if (!(svc.modes as string[]).includes(input.mode)) throw new Error("mode_not_supported");

  const area = normalizeArea(input.area ?? "");
  if (!area) throw new Error("locality_invalid");

  const ist = istNow();
  if (input.date < ist.date) throw new Error("validation_error");
  const [slotH, slotM] = input.time.split(":").map(Number);
  const slotMinutes = (slotH || 0) * 60 + (slotM || 0);
  const overrideApplied =
    input.date === ist.date &&
    slotMinutes < ist.minutes + SAME_DAY_MIN_LEAD_MINUTES &&
    input.sameDayOverride === true &&
    input.actor?.role === "owner";
  if (input.date === ist.date && slotMinutes < ist.minutes + SAME_DAY_MIN_LEAD_MINUTES && !overrideApplied) {
    throw new Error("same_day_cutoff");
  }

  // Coupon discount recomputed server-side: DB coupons table wins; the
  // static JK10 fallback covers environments where the table is unseeded.
  let disc = 0;
  let couponApplied: string | null = null;
  if (input.coupon) {
    const code = input.coupon.toUpperCase();
    const [dbCoupon] = await db.select().from(couponsTable).where(eq(couponsTable.code, code)).limit(1);
    if (dbCoupon) {
      if (!dbCoupon.active || (dbCoupon.maxUses != null && (dbCoupon.usedCount ?? 0) >= dbCoupon.maxUses)) {
        throw new Error("coupon_invalid");
      }
      disc = Math.round((svc.pricePaise * Number(dbCoupon.discountPct)) / 100);
      couponApplied = code;
    } else if (COUPONS[code]) {
      disc = Math.round(svc.pricePaise * COUPONS[code]);
      couponApplied = code;
    } else {
      throw new Error("coupon_invalid");
    }
    if (disc > svc.pricePaise) disc = svc.pricePaise;
  }

  const source = input.source ?? "website";
  const pendingVerification =
    source === "whatsapp" && (await enumLabelExists("booking_status", "pending_verification"));
  const initialStatus = source === "whatsapp" ? (pendingVerification ? "pending_verification" : "new") : "new";

  const customer = await getOrCreateCustomer({
    name: input.name,
    phone: input.phone,
    area,
    address: input.address ?? "",
    whatsappOptIn: input.whatsappOptIn,
  });

  const row = await runWithNewCode(() =>
    db.transaction(async (tx) => {
      // Serialize booking-number allocation inside the transaction
      // (backed by the booking_no UNIQUE constraint + advisory lock).
      await tx.execute(sql`SELECT pg_advisory_xact_lock(987654321)`);
      const seqRows = await tx.execute(sql`SELECT COALESCE(MAX(CAST(REGEXP_REPLACE(booking_no, '^JK-', '') AS int)), 1000) + 1 AS next_no FROM bookings WHERE booking_no ~ '^JK-[0-9]+$'`);
      const nextNo = Number((seqRows as unknown as { rows: { next_no: number | string }[] }).rows?.[0]?.next_no ?? 1001);
      const bookingNo = `JK-${nextNo}`;
      // OTP is minted server-side before insert; only its hash is stored.
      const plainOtp = String(1000 + Math.floor(Math.random() * 8999));

      const [inserted] = await tx.insert(bookingsTable).values({
        bookingNo,
        serviceId: svc.id,
        customerId: customer.id,
        customerName: input.name,
        customerPhone: normPhone(input.phone),
        customerPhoneDigits: input.phone.replace(/\D/g, "").slice(-10),
        address: input.address ?? "",
        area,
        mode: input.mode as "home" | "centre" | "hospital",
        date: input.date,
        time: input.time,
        durationMin: svc.durationMin,
        // Price/totals always from the DB services row — client prices ignored.
        pricePaise: svc.pricePaise,
        discountPaise: disc,
        couponCode: disc ? couponApplied : null,
        therapistPref: (input.therapistPref ?? "any") as "any" | "male" | "female",
        sameDay: input.sameDay ?? input.date === ist.date,
        notes: input.notes ?? "",
        painAreas: input.painAreas ?? [],
        source,
        status: initialStatus as typeof bookingsTable.$inferInsert["status"],
        otpHash: hashOtp(plainOtp),
        otp: null, // plaintext OTP not stored server-side; hash is what verification compares against
        otpExpiresAt: new Date(Date.now() + OTP_TTL_MS),
        visitToken: randomUUID(),
        planSteps: [],
        paymentStatus: "pending",
        paymentMethod: input.payOnline ? "online" : "none",
        termsVersion: input.acceptedTerms ? (input.termsVersion ?? "v1.0-2026-12") : null,
        termsAcceptedAt: input.acceptedTerms ? new Date() : null,
        privacyConsentAt: input.acceptedTerms ? new Date() : null,
        termsIp: input.acceptedTerms ? (input.termsIp ?? null) : null,
        termsUserAgent: input.acceptedTerms ? (input.termsUserAgent ?? null) : null,
        privacyVersion: input.acceptedTerms ? (input.privacyVersion ?? null) : null,
      }).returning();
      await tx.insert(bookingTimelineTable).values({
        bookingId: inserted.id,
        label: source === "whatsapp" ? "WhatsApp booking received · pending verification" : "Booking request received",
        actorRole: "customer",
      });
      await tx.insert(activityTable).values({ text: `New booking request · ${svc.name} · ${input.name}`, kind: "booking" });
      return inserted;
    }),
  );

  if (couponApplied && disc > 0) {
    // Best-effort usage counter for DB coupons (static fallback has none).
    await db.update(couponsTable)
      .set({ usedCount: sql`${couponsTable.usedCount} + 1` })
      .where(eq(couponsTable.code, couponApplied))
      .catch(() => {});
  }
  if (overrideApplied) {
    await logAdminAction({
      actorClerkId: input.actor?.id ?? null,
      actorEmail: input.actor?.email ?? null,
      action: "booking.same_day_cutoff_override",
      target: row.bookingNo,
      detail: `${input.date} ${input.time} booked inside the same-day lead window by owner override`,
    });
  }
  return row;
}

export async function getBookingByNoOrId(id: string) {
  const rows = await db.select().from(bookingsTable)
    .where(sql`${bookingsTable.bookingNo} = ${id} OR ${bookingsTable.id}::text = ${id}`)
    .limit(1);
  return rows[0];
}

export async function getBookingsByCustomerId(customerId: string) {
  return db.select().from(bookingsTable)
    .where(eq(bookingsTable.customerId, customerId))
    .orderBy(desc(bookingsTable.createdAt));
}

/** Public/consumer booking DTO: nested timeline, payment, report, review + slug refs. */
export async function getBookingDto(bookingNo: string, opts: { includeSensitive?: boolean } = {}) {
  const includeSensitive = opts.includeSensitive ?? false;
  const b = await getBookingByNoOrId(bookingNo);
  if (!b) return null;

  const [timelines, reviewRows, svcRows, trainerRows] = await Promise.all([
    db.select().from(bookingTimelineTable).where(eq(bookingTimelineTable.bookingId, b.id)).orderBy(asc(bookingTimelineTable.at)),
    db.select().from(reviewsTable).where(eq(reviewsTable.bookingId, b.id)).limit(1),
    db.select({ id: servicesTable.id, slug: servicesTable.slug }).from(servicesTable).where(eq(servicesTable.id, b.serviceId)).limit(1),
    b.trainerId ? db.select({ id: trainersTable.id, code: trainersTable.code }).from(trainersTable).where(eq(trainersTable.id, b.trainerId)).limit(1) : Promise.resolve([]),
  ]);

  const rv = reviewRows[0];
  return {
    id: b.bookingNo,
    bookingNo: b.bookingNo,
    serviceId: svcRows[0]?.slug ?? b.serviceId,
    customerId: b.customerId ?? undefined,
    customerName: b.customerName,
    customerPhone: b.customerPhone,
    address: includeSensitive ? b.address : undefined,
    area: includeSensitive ? b.area : b.area,
    mode: b.mode,
    date: b.date,
    time: b.time ? b.time.slice(0, 5) : undefined,
    durationMin: b.durationMin,
    pricePaise: b.pricePaise,
    discountPaise: b.discountPaise ?? 0,
    couponCode: b.couponCode ?? undefined,
    therapistPref: b.therapistPref,
    sameDay: b.sameDay,
    notes: includeSensitive ? (b.notes ?? "") : "",
    painAreas: includeSensitive ? (b.painAreas ?? []) : [],
    source: b.source,
    status: b.status,
    trainerId: trainerRows[0]?.code ?? b.trainerId ?? undefined,
    createdAt: b.createdAt ? b.createdAt.toISOString() : undefined,
    arrivedAt: b.arrivedAt ? b.arrivedAt.toISOString() : undefined,
    startedAt: b.startedAt ? b.startedAt.toISOString() : undefined,
    completedAt: b.completedAt ? b.completedAt.toISOString() : undefined,
    departedAt: b.departedAt ? b.departedAt.toISOString() : undefined,
    report: includeSensitive ? (b.reportChecklist ? { checklist: b.reportChecklist, notes: b.reportNotes ?? "", photos: b.reportPhotos ?? [] } : undefined) : undefined,
    review: rv
      ? { rating: rv.rating, punctuality: rv.punctuality, quality: rv.quality, behaviour: rv.behaviour, text: rv.text ?? "", at: rv.createdAt ? rv.createdAt.toISOString() : undefined }
      : undefined,
    paymentStatus: b.paymentStatus,
    paymentMethod: b.paymentMethod,
    plan: (b.planSteps as { title: string; detail?: string }[] | null) ?? [],
    visitToken: includeSensitive ? (b.visitToken ?? undefined) : undefined,
    otp: includeSensitive ? (b.otp ?? undefined) : undefined,
    // End OTP is customer-only and only while the session is live. It must
    // never reach trainer/admin state payloads (the trainer must ask the
    // customer for it in person).
    endOtp:
      includeSensitive && b.status === "in_service" ? (b.endOtp ?? undefined) : undefined,
    endedBy: b.endedBy ?? undefined,
    payoutHold: b.payoutHold ?? false,
    disputeFlag: b.disputeFlag ?? false,
    customerConfirmedAt: b.customerConfirmedAt ? b.customerConfirmedAt.toISOString() : undefined,
    refundFlag: b.refundFlag ?? false,
    // terms_ip / terms_user_agent are audit-only and never leave the server.
    termsVersion: includeSensitive ? (b.termsVersion ?? undefined) : undefined,
    termsAcceptedAt: includeSensitive ? (b.termsAcceptedAt ? b.termsAcceptedAt.toISOString() : undefined) : undefined,
    privacyConsentAt: includeSensitive ? (b.privacyConsentAt ? b.privacyConsentAt.toISOString() : undefined) : undefined,
    privacyVersion: includeSensitive ? (b.privacyVersion ?? undefined) : undefined,
    timeline: timelines.map((t) => ({ at: t.at ? t.at.toISOString() : undefined, label: t.label })),
  };
}

export async function updateBooking(id: string, patch: Record<string, unknown>) {
  await db.update(bookingsTable).set(patch).where(eq(bookingsTable.id, id));
}

export async function addTimeline(bookingId: string, label: string, actorRole = "system") {
  await db.insert(bookingTimelineTable).values({ bookingId, label, actorRole });
}

export async function pushActivity(text: string, kind: "booking" | "assign" | "arrive" | "start" | "complete" | "review" | "complaint" | "payment" | "event" | "message" | "order" | "gallery") {
  await db.insert(activityTable).values({ text, kind });
}

/* ------------------------------ booking actions ------------------------------ */

export async function confirmBooking(id: string) {
  const b = await getBookingByNoOrId(id);
  if (!b) return false;
  await updateBooking(b.id, { status: "confirmed" });
  await addTimeline(b.id, "Confirmed by owner · WhatsApp sent", "owner");
  return true;
}

/** Customer self-cancel: only while no trainer assigned AND within 24h of
 * booking creation (server-clock IST, per consent rule). Otherwise 409 with
 * a "contact JK Admin" reason. */
export async function cancelBookingByCustomer(id: string, opts: { reason?: string } = {}) {
  const b = await getBookingByNoOrId(id);
  if (!b) return false;
  if (b.trainerId) throw new Error("trainer_assigned"); // after assignment: admin-only cancel
  const now = new Date();
  const created = b.createdAt ? new Date(b.createdAt).getTime() : now.getTime();
  if (now.getTime() - created > 24 * 60 * 60 * 1000) throw new Error("cancel_window_closed"); // after 24h: admin-only
  return cancelBooking(id, { by: "customer", reason: opts.reason ?? "Customer cancelled within free-cancel window" });
}

/** Owner cancel (admin override for any booking), with optional audit actor. */
export async function cancelBooking(id: string, opts: { by?: "owner" | "customer"; reason?: string } = {}) {
  const b = await getBookingByNoOrId(id);
  if (!b) return false;
  const by = opts.by ?? "owner";
  const patch: Record<string, unknown> = {
    status: "cancelled",
    cancelledBy: by,
    cancelReason: opts.reason ?? null,
  };
  // Prepaid bookings cancelled before service: flag for admin refund processing.
  if (b.paymentStatus === "paid") patch.refundFlag = true;
  await updateBooking(b.id, patch);
  // Any pending trainer interests are declined with the booking.
  await db.update(bookingInterestsTable)
    .set({ status: "declined", decidedAt: new Date(), decidedBy: by })
    .where(and(eq(bookingInterestsTable.bookingId, b.id), eq(bookingInterestsTable.status, "interested")));
  await addTimeline(b.id, by === "customer" ? "Cancelled by customer" : "Cancelled", by);
  return true;
}

export async function assignTrainer(id: string, trainerId: string, opts: { actorEmail?: string | null; actorClerkId?: string | null } = {}) {
  const b = await getBookingByNoOrId(id);
  if (!b) return false;
  if (!["new", "confirmed", "pending_verification"].includes(b.status ?? "")) {
    throw new Error("bad_status_transition");
  }
  const tr = (await db.select().from(trainersTable).where(eq(trainersTable.code, trainerId)).limit(1))[0];
  if (!tr) throw new Error("trainer_not_found");
  if (tr.offDuty) throw new Error("trainer_unavailable");
  await updateBooking(b.id, { trainerId: tr.id, status: "assigned" });
  // Admin decision side-effects: selected interest wins, others declined.
  const decidedBy = opts.actorEmail ?? opts.actorClerkId ?? "owner";
  const now = new Date();
  await db.update(bookingInterestsTable)
    .set({ status: "selected", decidedAt: now, decidedBy })
    .where(and(eq(bookingInterestsTable.bookingId, b.id), eq(bookingInterestsTable.trainerId, tr.id)));
  const declined = await db.update(bookingInterestsTable)
    .set({ status: "declined", decidedAt: now, decidedBy })
    .where(and(eq(bookingInterestsTable.bookingId, b.id), eq(bookingInterestsTable.status, "interested")))
    .returning({ id: bookingInterestsTable.id });
  await addTimeline(b.id, `${tr.name} assigned`, "owner");
  if (declined.length) {
    await addTimeline(b.id, `Assignment decided by admin · ${declined.length} other interest(s) declined`, "owner");
  }
  await pushActivity(`${tr.name} assigned · ${b.bookingNo}`, "assign");
  return true;
}

/** Trainer says "I'm available" for an open request — admin decides assignment. */
export async function expressTrainerInterest(bookingId: string, trainerCode: string, note?: string) {
  const b = await getBookingByNoOrId(bookingId);
  if (!b) throw new Error("not_found");
  const [tr] = await db.select().from(trainersTable)
    .where(sql`${trainersTable.code} = ${trainerCode}`).limit(1);
  if (!tr) throw new Error("trainer_not_found");
  if (tr.offDuty) throw new Error("trainer_unavailable");
  if (!["new", "confirmed"].includes(b.status ?? "") || b.trainerId) throw new Error("job_unavailable");
  const [svc] = await db.select({ slug: servicesTable.slug }).from(servicesTable)
    .where(eq(servicesTable.id, b.serviceId)).limit(1);
  const slug = svc?.slug ?? b.serviceId;
  if (tr.serviceSlugs?.length && !tr.serviceSlugs.includes(slug)) throw new Error("service_mismatch");
  const [row] = await db.insert(bookingInterestsTable)
    .values({ bookingId: b.id, trainerId: tr.id, status: "interested", note: note?.trim() ? note.trim().slice(0, 300) : null })
    .onConflictDoUpdate({
      target: [bookingInterestsTable.bookingId, bookingInterestsTable.trainerId],
      set: { status: "interested", note: note?.trim() ? note.trim().slice(0, 300) : null, decidedAt: null, decidedBy: null },
    })
    .returning();
  await addTimeline(b.id, `${tr.name} said they're available · waiting for admin`, "trainer");
  await pushActivity(`${tr.name} interested · ${b.bookingNo} · waiting for admin`, "assign");
  return row;
}

export async function withdrawTrainerInterest(bookingId: string, trainerCode: string) {
  const b = await getBookingByNoOrId(bookingId);
  if (!b) throw new Error("not_found");
  const [tr] = await db.select().from(trainersTable)
    .where(sql`${trainersTable.code} = ${trainerCode}`).limit(1);
  if (!tr) throw new Error("trainer_not_found");
  const [row] = await db.update(bookingInterestsTable)
    .set({ status: "withdrawn", decidedAt: new Date() })
    .where(and(
      eq(bookingInterestsTable.bookingId, b.id),
      eq(bookingInterestsTable.trainerId, tr.id),
      eq(bookingInterestsTable.status, "interested"),
    ))
    .returning();
  if (!row) throw new Error("not_found");
  await addTimeline(b.id, `${tr.name} withdrew availability`, "trainer");
  return row;
}

/** Admin declines one trainer's interest without assigning anyone. */
export async function declineTrainerInterest(bookingId: string, trainerCode: string, actorEmail?: string | null) {
  const b = await getBookingByNoOrId(bookingId);
  if (!b) throw new Error("not_found");
  const [tr] = await db.select().from(trainersTable)
    .where(sql`${trainersTable.code} = ${trainerCode}`).limit(1);
  if (!tr) throw new Error("trainer_not_found");
  const [row] = await db.update(bookingInterestsTable)
    .set({ status: "declined", decidedAt: new Date(), decidedBy: actorEmail ?? "owner" })
    .where(and(
      eq(bookingInterestsTable.bookingId, b.id),
      eq(bookingInterestsTable.trainerId, tr.id),
      eq(bookingInterestsTable.status, "interested"),
    ))
    .returning();
  if (!row) throw new Error("not_found");
  await addTimeline(b.id, `${tr.name}'s interest declined by admin`, "owner");
  return row;
}

export async function markArrived(id: string, otp: string): Promise<boolean> {
  const b = await getBookingByNoOrId(id);
  if (!b || b.status !== "assigned" || !otpMatches(b, otp)) return false;
  if (b.otpExpiresAt && new Date(b.otpExpiresAt).getTime() < Date.now()) return false;
  await updateBooking(b.id, { status: "arrived", arrivedAt: new Date() });
  await addTimeline(b.id, "Trainer arrived (OTP verified)", "trainer");
  return true;
}

export async function startService(id: string) {
  const b = await getBookingByNoOrId(id);
  if (!b) return false;
  // Idempotent re-entry from the live screen: never reset the timer or
  // re-mint (rotate) the end OTP mid-session.
  if (b.status === "in_service") return true;
  if (b.status !== "arrived") return false;
  const now = new Date();
  await updateBooking(b.id, { status: "in_service", startedAt: now, ...issueEndOtpPatch(b, now) });
  await addTimeline(b.id, "Service started · timer running", "trainer");
  await addSessionEvent(b.id, "session_started", "Session timer started (OTP)", { at: now.toISOString() });
  await pushActivity(`${b.customerName} · service started`, "start");
  return true;
}

export interface CompleteServiceInput {
  checklist: string[];
  notes?: string;
  /** The separate END otp (not the arrival otp). */
  otp: string;
  collected?: "cash" | "upi";
  photos?: string[];
  geo?: { lat: number; lng: number } | null;
}

/**
 * End a live session. Cheat-proofing, all enforced server-side:
 *  - status must be in_service (a booking cannot be completed before it starts)
 *  - the END otp (minted at start, different from arrival OTP, expiring,
 *    single-use) must match. Legacy live sessions started before end-OTP
 *    minting fall back to the arrival OTP but are payout-held for review.
 *  - every checklist item must belong to the booked service
 *  - short sessions (<80% of planned) or partial checklists are completed
 *    but payout-held; payout also waits for customer confirmation
 * Optional `trainerUuid` additionally binds the caller to the assigned trainer.
 */
export async function completeService(
  id: string,
  input: CompleteServiceInput,
  opts: { trainerUuid?: string | null; endedBy?: "trainer" | "owner" } = {},
): Promise<boolean> {
  const b = await getBookingByNoOrId(id);
  if (!b || b.status !== "in_service") return false;
  if (opts.trainerUuid && b.trainerId !== opts.trainerUuid) return false;

  const hasEndOtp = Boolean(b.endOtpHash || b.endOtp);
  const legacyFallback = !hasEndOtp;
  if (hasEndOtp ? !endOtpMatches(b, input.otp) : !otpMatches(b, input.otp)) return false;

  const [svc] = await db.select().from(servicesTable).where(eq(servicesTable.id, b.serviceId)).limit(1);
  const serviceChecklist: string[] = svc?.checklist ?? [];
  const submitted = [...new Set(input.checklist)];
  if (!submitted.length) return false;
  if (serviceChecklist.length && submitted.some((c) => !serviceChecklist.includes(c))) return false;

  const now = new Date();
  const { elapsedMin, plannedMin, ratio } = sessionElapsedRatio(b, now);
  const shortSession = ratio < SHORT_SESSION_RATIO;
  const partialChecklist = serviceChecklist.length > 0 && submitted.length < serviceChecklist.length;
  const payoutHold = Boolean(b.payoutHold || b.disputeFlag || legacyFallback || shortSession || partialChecklist);

  const patch: Record<string, unknown> = {
    status: "completed",
    completedAt: now,
    endedBy: opts.endedBy ?? (opts.trainerUuid ? "trainer" : "trainer"),
    reportChecklist: submitted,
    reportNotes: input.notes ?? "",
    reportPhotos: input.photos ?? [],
    // Single-use: the end OTP cannot be replayed.
    endOtp: null,
    endOtpHash: null,
    endOtpExpiresAt: null,
    payoutHold,
  };
  if (input.collected && b.paymentStatus !== "paid") {
    // On-site cash/UPI is only *recorded* here — it becomes paid only after
    // the owner verifies the collection (see verifyCollection).
    patch.paymentStatus =
      (await enumLabelExists("payment_status", "pending_owner_verification"))
        ? "pending_owner_verification"
        : "pending";
    patch.paymentMethod = input.collected;
  }
  await updateBooking(b.id, patch);
  await addSessionEvent(b.id, "session_completed", "Session completed · end OTP verified", {
    at: now.toISOString(),
    elapsedMin: Math.round(elapsedMin),
    plannedMin,
    shortSession,
    partialChecklist,
    legacyOtpFallback: legacyFallback,
    payoutHold,
    geo: input.geo ?? null,
  });
  await addTimeline(
    b.id,
    `Service completed · report submitted (end OTP verified)${shortSession ? ` · early end ${Math.round(elapsedMin)}/${plannedMin} min · payout held` : ""}${legacyFallback ? " · legacy OTP · payout held" : ""}`,
    "trainer",
  );
  await pushActivity(`${b.customerName} · service completed`, "complete");
  return true;
}

/** Departure is only valid immediately after an OTP-verified completion. */
export async function markDeparted(id: string, opts: { trainerUuid?: string | null } = {}) {
  const b = await getBookingByNoOrId(id);
  if (!b || b.status !== "completed") return false;
  if (opts.trainerUuid && b.trainerId !== opts.trainerUuid) return false;
  await updateBooking(b.id, { status: "departed", departedAt: new Date() });
  await addTimeline(b.id, "Trainer departed · feedback link sent", "trainer");
  return true;
}

/** Customer signals during a live session that the trainer left early / a
 *  problem occurred. Does NOT end the session or decide pay — it flags the
 *  booking so payout is held until the owner reviews. */
export async function reportSessionDispute(bookingId: string, reason: string): Promise<boolean> {
  const b = await getBookingByNoOrId(bookingId);
  if (!b || !["arrived", "in_service", "completed", "departed"].includes(b.status ?? "")) return false;
  await updateBooking(b.id, { disputeFlag: true, payoutHold: true });
  await addSessionEvent(b.id, "customer_dispute", `Customer dispute · ${reason}`, { reason, at: new Date().toISOString() });
  await addTimeline(b.id, `Customer raised a concern · payout held · ${reason}`, "customer");
  await pushActivity(`${b.customerName} · session concern raised · payout held`, "complaint");
  return true;
}

/** Owner-only emergency end of a live/stuck session. Always payout-held:
 *  the owner must explicitly release the hold after review. */
export async function forceEndSession(bookingId: string, reason: string): Promise<boolean> {
  const b = await getBookingByNoOrId(bookingId);
  if (!b) return false;
  if (!["arrived", "in_service", "completed"].includes(b.status ?? "")) return false;
  const now = new Date();
  const patch: Record<string, unknown> = {
    payoutHold: true,
    endedBy: "owner",
    endOtp: null,
    endOtpHash: null,
    endOtpExpiresAt: null,
  };
  if (!b.completedAt) {
    patch.status = "departed";
    patch.completedAt = now;
    patch.departedAt = now;
    patch.reportChecklist = b.reportChecklist ?? [];
    patch.reportNotes = b.reportNotes ?? "";
  } else if (b.status === "completed") {
    patch.status = "departed";
    patch.departedAt = now;
  }
  await updateBooking(b.id, patch);
  await addSessionEvent(b.id, "force_ended", `Owner force-ended session · ${reason}`, { reason, at: now.toISOString() });
  await addTimeline(b.id, `Session force-ended by owner · payout held for review · ${reason}`, "owner");
  await pushActivity(`${b.customerName} · session force-ended by owner · payout held`, "complaint");
  return true;
}

/** Owner sets/clears the payout hold after reviewing a flagged session. */
export async function setSessionPayoutHold(bookingId: string, hold: boolean, reason?: string): Promise<boolean> {
  const b = await getBookingByNoOrId(bookingId);
  if (!b) return false;
  await updateBooking(b.id, { payoutHold: hold });
  await addTimeline(b.id, hold ? `Payout held by owner${reason ? ` · ${reason}` : ""}` : `Payout hold released by owner${reason ? ` · ${reason}` : ""}`, "owner");
  if (hold) await pushActivity(`${b.customerName} · payout held by owner`, "complaint");
  return true;
}

/** Persist a Razorpay order id on a booking (created server-side). */
export async function storeRazorpayOrder(bookingNo: string, orderId: string) {
  const b = await getBookingByNoOrId(bookingNo);
  if (!b) throw new Error("not_found");
  await updateBooking(b.id, { paymentRazorpayOrderId: orderId });
}

/** Find a booking by its Razorpay order id and settle it as paid-online.
 *  If expectedAmountPaise is provided, the Razorpay order amount must match
 *  the booking's payable amount (pricePaise - discountPaise) to prevent
 *  amount-tampering / cross-order settlement attacks.
 */
export async function settleOnlinePayment(orderId: string, paymentId: string, opts: { expectedAmountPaise?: number } = {}) {
  const [b] = await db.select().from(bookingsTable).where(eq(bookingsTable.paymentRazorpayOrderId, orderId)).limit(1);
  if (!b) throw new Error("not_found");
  // Already settled (replayed verification call) — no-op, still report success.
  if (b.paymentStatus === "paid" && b.paymentMethod === "online") return b;

  // Amount verification: the Razorpay order amount must equal the booking's
  // payable amount. This prevents an attacker from settling a booking using a
  // Razorpay order created for a different (cheaper) booking.
  const payable = b.pricePaise - (b.discountPaise ?? 0);
  if (opts.expectedAmountPaise !== undefined && opts.expectedAmountPaise !== payable) {
    throw new Error("amount_mismatch");
  }

  await updateBooking(b.id, {
    paymentStatus: "paid",
    paymentMethod: "online",
    paymentRazorpayPaymentId: paymentId,
    paymentSettledAt: new Date(),
  });
  await addTimeline(b.id, `Online payment received · ${paymentId.slice(-6)}`, "customer");
  await pushActivity(`${b.customerName} paid online · ${paymentId.slice(-6)}`, "payment");
  return b;
}

/** Trainer records cash/UPI collected at the visit. Stays unpaid until the owner verifies. */
export async function recordCollection(id: string, method: "cash" | "upi") {
  const b = await getBookingByNoOrId(id);
  if (!b) return false;
  const status =
    (await enumLabelExists("payment_status", "pending_owner_verification"))
      ? "pending_owner_verification"
      : "pending";
  await updateBooking(b.id, { paymentStatus: status, paymentMethod: method });
  await addTimeline(b.id, `Cash/UPI collected by trainer · ${method.toUpperCase()} · pending owner verification`, "trainer");
  await pushActivity(`${b.bookingNo} · ${method.toUpperCase()} collected · pending owner verification`, "payment");
  return true;
}

/** Owner verifies a recorded collection (UTR/reference checked) and marks paid. */
export async function verifyCollection(id: string, method?: "cash" | "upi") {
  const b = await getBookingByNoOrId(id);
  if (!b) return false;
  const effective: "cash" | "upi" | "online" | "none" =
    method ?? (b.paymentMethod === "cash" || b.paymentMethod === "upi" ? b.paymentMethod : "upi");
  await updateBooking(b.id, { paymentStatus: "paid", paymentMethod: effective, paymentSettledAt: new Date() });
  await addTimeline(b.id, `Payment verified by owner · ${String(effective).toUpperCase()}`, "owner");
  await pushActivity(`${b.bookingNo} · payment verified · ${String(effective).toUpperCase()}`, "payment");
  return true;
}

export async function markPaid(id: string, method: "cash" | "upi") {
  return verifyCollection(id, method);
}

/* ---------------------------------- QR sessions ---------------------------------- */

export async function addSessionEvent(bookingId: string, kind: string, label?: string, payload?: Record<string, unknown>) {
  await db.insert(sessionEventsTable).values({
    bookingId,
    kind,
    label: label ?? null,
    payload: payload ? JSON.parse(JSON.stringify(payload)) : null,
  });
}

export async function getSessionEvents(bookingId: string) {
  return db.select().from(sessionEventsTable).where(eq(sessionEventsTable.bookingId, bookingId)).orderBy(asc(sessionEventsTable.at));
}

/** Validate QR token and start the session (arrival + timer). */
export async function startSessionFromScan(
  id: string,
  tokenRaw: string,
  opts: { trainerUuid?: string | null } = {},
): Promise<{ ok: boolean; reason?: string; booking?: typeof bookingsTable.$inferSelect }> {
  const token = tokenRaw.trim();
  let b = await getBookingByNoOrId(id);
  if (!b || b.visitToken !== token) {
    // Resolve by token: the QR is the credential, the booking named in the
    // URL is just context. Trainers often scan from a different job screen
    // than the customer's booking (e.g. customer has two bookings) — the
    // token still identifies exactly one session, and this route is
    // staff-gated, so starting that booking is safe and expected.
    const byToken = await db.select().from(bookingsTable).where(eq(bookingsTable.visitToken, token)).limit(1);
    if (byToken[0]) {
      b = byToken[0];
    } else if (!b) {
      return { ok: false, reason: "not_found" };
    } else if (!b.visitToken) {
      return { ok: false, reason: "no_visit_token" };
    } else {
      return { ok: false, reason: "wrong_token" };
    }
  }
  if (["in_service", "completed", "departed", "cancelled"].includes(b.status ?? "")) {
    return { ok: false, reason: "bad_status_transition" };
  }
  // A trainer may only start the booking assigned to them (owner exempt —
  // the route passes no trainerUuid for owners).
  if (opts.trainerUuid && b.trainerId !== opts.trainerUuid) {
    return { ok: false, reason: "forbidden" };
  }
  const now = new Date();
  await updateBooking(b.id, { status: "in_service", arrivedAt: now, startedAt: now, ...issueEndOtpPatch(b, now) });
  await addTimeline(b.id, "Trainer arrived (QR verified) · session started", "trainer");
  await addSessionEvent(b.id, "scan", "QR token verified", { trainerId: b.trainerId ?? null });
  await addSessionEvent(b.id, "session_started", "Session timer started at scan", { at: now.toISOString() });
  await pushActivity(`${b.customerName} · session started via QR`, "start");
  const fresh = await getBookingByNoOrId(b.bookingNo);
  return { ok: true, booking: fresh };
}

/** Record a completed step while the session is live. */
export async function completePlanStep(id: string, index: number, title?: string) {
  const b = await getBookingByNoOrId(id);
  if (!b) return false;
  if (b.status !== "in_service") return false;
  await addSessionEvent(b.id, "step_completed", `Step completed: ${title ?? `#${index + 1}`}`, { index });
  return true;
}

/** Owner/reviewer sets the per-customer plan steps (visual command lines). */
export async function updateBookingPlan(id: string, steps: { title: string; detail?: string }[]) {
  const b = await getBookingByNoOrId(id);
  if (!b) return false;
  await updateBooking(b.id, { planSteps: steps });
  await addTimeline(b.id, `Session plan updated · ${steps.length} steps`, "owner");
  return true;
}

/* ---------------------------------- workouts ---------------------------------- */

export const WORKOUT_SEVERITY_DEDUCTION: Record<string, number> = { minor: 2, moderate: 5, major: 10 };

export interface WorkoutItemInput {
  exerciseId?: string;
  name?: string;
  category?: string;
  subcategory?: string;
  sets?: number | null;
  reps?: number | null;
  durationSec?: number | null;
  restSec?: number | null;
  cues?: string | null;
  targetAreas?: string[];
  mediaUrl?: string | null;
}

function workoutItemStatus(r: { trainerDoneAt: Date | null; customerDoneAt: Date | null }) {
  if (r.trainerDoneAt && r.customerDoneAt) return "dual_verified" as const;
  if (r.trainerDoneAt) return "trainer_done" as const;
  if (r.customerDoneAt) return "customer_done" as const;
  return "pending" as const;
}

function computeWorkoutScore(
  items: { trainerDoneAt: Date | null; customerDoneAt: Date | null }[],
  errors: { deduction: number }[],
) {
  const totalDeduction = errors.reduce((a, e) => a + (e.deduction ?? 0), 0);
  const dualDone = items.filter((i) => i.trainerDoneAt && i.customerDoneAt).length;
  return {
    formScore: Math.max(0, 100 - totalDeduction),
    adherencePct: items.length ? Math.round((dualDone / items.length) * 100) : 0,
    totalDeduction,
    dualDone,
    total: items.length,
  };
}

type WorkoutAssignmentRow = typeof workoutAssignmentsTable.$inferSelect;
type WorkoutItemRowDb = typeof workoutItemsTable.$inferSelect;
type WorkoutErrorRowDb = typeof workoutErrorsTable.$inferSelect;

function mapWorkoutDto(
  assignment: WorkoutAssignmentRow,
  items: WorkoutItemRowDb[],
  errors: WorkoutErrorRowDb[],
  mediaByExerciseId?: Map<string, string | null>,
) {
  return {
    id: assignment.id,
    title: assignment.title,
    status: assignment.status,
    scheduledDate: assignment.scheduledDate ?? null,
    items: items.map((i) => ({
      id: i.id,
      exerciseId: i.exerciseId ?? null,
      name: i.name,
      category: i.category,
      subcategory: i.subcategory ?? null,
      position: i.position,
      sets: i.sets ?? null,
      reps: i.reps ?? null,
      durationSec: i.durationSec ?? null,
      restSec: i.restSec ?? null,
      cues: i.cues ?? null,
      targetAreas: i.targetAreas ?? [],
      // Assigned snapshot first (what was assigned), then the live library
      // illustration for items created before snapshots existed.
      mediaUrl: i.mediaUrl ?? (i.exerciseId ? mediaByExerciseId?.get(i.exerciseId) ?? null : null),
      trainerDoneAt: ts(i.trainerDoneAt) ?? null,
      customerDoneAt: ts(i.customerDoneAt) ?? null,
      status: workoutItemStatus(i),
    })),
    errors: errors.map((e) => ({
      id: e.id,
      itemId: e.itemId,
      tags: e.tags ?? [],
      severity: e.severity,
      deduction: e.deduction,
      notes: e.notes ?? null,
      createdAt: ts(e.createdAt),
    })),
    score: computeWorkoutScore(items, errors),
  };
}

/** Group workout DTOs by booking uuid (persisted assignments only). */
async function fetchWorkoutMaps(bookingUuids: string[]) {
  const out = new Map<string, ReturnType<typeof mapWorkoutDto>>();
  if (!bookingUuids.length) return out;
  const assignments = await db.select().from(workoutAssignmentsTable)
    .where(inArray(workoutAssignmentsTable.bookingId, bookingUuids));
  if (!assignments.length) return out;
  const items = await db.select().from(workoutItemsTable)
    .where(inArray(workoutItemsTable.assignmentId, assignments.map((a) => a.id)))
    .orderBy(asc(workoutItemsTable.position));
  const itemIds = items.map((i) => i.id);
  const errors = itemIds.length
    ? await db.select().from(workoutErrorsTable).where(inArray(workoutErrorsTable.itemId, itemIds))
    : [];
  const exerciseIds = [...new Set(items.map((i) => i.exerciseId).filter(Boolean))] as string[];
  const exMediaRows = exerciseIds.length
    ? await db.select({ id: exercisesTable.id, mediaUrl: exercisesTable.mediaUrl }).from(exercisesTable).where(inArray(exercisesTable.id, exerciseIds))
    : [];
  const mediaByExerciseId = new Map(exMediaRows.map((e) => [e.id, e.mediaUrl ?? null]));
  const itemsBy = new Map<string, WorkoutItemRowDb[]>();
  for (const i of items) {
    const list = itemsBy.get(i.assignmentId) ?? [];
    list.push(i);
    itemsBy.set(i.assignmentId, list);
  }
  const errorsByItem = new Map<string, WorkoutErrorRowDb[]>();
  for (const e of errors) {
    const list = errorsByItem.get(e.itemId) ?? [];
    list.push(e);
    errorsByItem.set(e.itemId, list);
  }
  for (const a of assignments) {
    if (!a.bookingId) continue;
    const aItems = itemsBy.get(a.id) ?? [];
    out.set(a.bookingId, mapWorkoutDto(a, aItems, aItems.flatMap((i) => errorsByItem.get(i.id) ?? []), mediaByExerciseId));
  }
  return out;
}

/** In-memory DTO for legacy planSteps bookings (admin display; not persisted). */
function synthesizeLegacyWorkout(booking: typeof bookingsTable.$inferSelect) {
  const steps = (booking.planSteps as { title: string; detail?: string }[] | null) ?? [];
  if (!steps.length) return null;
  const items: WorkoutItemRowDb[] = steps.map((s, i) => ({
    id: `legacy-${booking.id}-${i}`,
    assignmentId: "",
    exerciseId: null,
    position: i,
    name: s.title,
    category: "General",
    subcategory: null,
    sets: null, reps: null, durationSec: null, restSec: null,
    cues: s.detail ?? null,
    targetAreas: [],
    mediaUrl: null,
    trainerDoneAt: null, trainerDoneBy: null,
    customerDoneAt: null, customerDoneBy: null,
    createdAt: booking.createdAt ?? new Date(),
  }));
  return mapWorkoutDto(
    {
      id: `legacy-${booking.id}`, bookingId: booking.id, customerId: booking.customerId,
      trainerId: booking.trainerId, title: "Session workout", status: "assigned",
      scheduledDate: booking.date, notes: null,
      createdAt: booking.createdAt ?? new Date(), updatedAt: booking.createdAt ?? new Date(),
    } as WorkoutAssignmentRow,
    items,
    [],
  );
}

/** Persist a workout from legacy planSteps the first time it is needed. */
async function ensureWorkoutFromPlan(booking: typeof bookingsTable.$inferSelect) {
  const steps = (booking.planSteps as { title: string; detail?: string }[] | null) ?? [];
  if (!steps.length) return null;
  const [existing] = await db.select().from(workoutAssignmentsTable)
    .where(eq(workoutAssignmentsTable.bookingId, booking.id)).limit(1);
  if (existing) return existing;
  const [assignment] = await db.insert(workoutAssignmentsTable).values({
    bookingId: booking.id,
    customerId: booking.customerId ?? null,
    trainerId: booking.trainerId ?? null,
    title: "Session workout",
    status: booking.trainerId ? "assigned" : "draft",
    scheduledDate: booking.date,
  }).returning();
  if (steps.length) {
    await db.insert(workoutItemsTable).values(steps.map((s, i) => ({
      assignmentId: assignment.id,
      position: i,
      name: s.title,
      category: "General",
      cues: s.detail ?? null,
      targetAreas: [],
    })));
  }
  return assignment;
}

export async function getWorkoutForBooking(bookingNo: string) {
  const b = await getBookingByNoOrId(bookingNo);
  if (!b) return null;
  await ensureWorkoutFromPlan(b);
  const map = await fetchWorkoutMaps([b.id]);
  const dto = map.get(b.id);
  return dto ? { ...dto, bookingId: b.bookingNo } : null;
}

export async function upsertBookingWorkout(
  bookingNo: string,
  input: { title?: string; scheduledDate?: string | null; items: WorkoutItemInput[] },
) {
  const b = await getBookingByNoOrId(bookingNo);
  if (!b) throw new Error("not_found");
  const [existing] = await db.select().from(workoutAssignmentsTable)
    .where(eq(workoutAssignmentsTable.bookingId, b.id)).limit(1);
  if (existing) {
    const existingItems = await db.select({ id: workoutItemsTable.id, trainerDoneAt: workoutItemsTable.trainerDoneAt, customerDoneAt: workoutItemsTable.customerDoneAt })
      .from(workoutItemsTable).where(eq(workoutItemsTable.assignmentId, existing.id));
    const started = existingItems.some((i) => i.trainerDoneAt || i.customerDoneAt);
    if (started) throw new Error("workout_locked");
    if (existingItems.length) {
      await db.delete(workoutItemsTable).where(eq(workoutItemsTable.assignmentId, existing.id));
    }
  }
  // Resolve snapshots from the library where exerciseId is given.
  const exIds = [...new Set(input.items.map((i) => i.exerciseId).filter(Boolean))] as string[];
  const exRows = exIds.length
    ? await db.select().from(exercisesTable).where(inArray(exercisesTable.id, exIds))
    : [];
  const exById = new Map(exRows.map((e) => [e.id, e]));

  const resolved = input.items.map((i, idx) => {
    const ex = i.exerciseId ? exById.get(i.exerciseId) : undefined;
    const name = (i.name?.trim() || ex?.name || "").trim();
    if (!name) throw new Error("validation: every workout item needs an exercise");
    return {
      exerciseId: ex?.id ?? null,
      position: idx,
      name,
      category: i.category?.trim() || ex?.category || "General",
      subcategory: i.subcategory?.trim() || ex?.subcategory || null,
      sets: i.sets ?? null,
      reps: i.reps ?? null,
      durationSec: i.durationSec ?? null,
      restSec: i.restSec ?? null,
      cues: i.cues?.trim() || ex?.cues || null,
      targetAreas: i.targetAreas?.length ? i.targetAreas : (ex?.targetAreas ?? []),
      mediaUrl: ex?.mediaUrl ?? i.mediaUrl?.trim() ?? null,
    };
  });

  let assignment = existing ?? null;
  if (!assignment) {
    [assignment] = await db.insert(workoutAssignmentsTable).values({
      bookingId: b.id,
      customerId: b.customerId ?? null,
      trainerId: b.trainerId ?? null,
      title: input.title?.trim() || "Session workout",
      status: b.trainerId ? "assigned" : "draft",
      scheduledDate: input.scheduledDate ?? b.date,
    }).returning();
  } else {
    [assignment] = await db.update(workoutAssignmentsTable)
      .set({
        title: input.title?.trim() || assignment.title,
        trainerId: b.trainerId ?? assignment.trainerId,
        customerId: b.customerId ?? assignment.customerId,
        scheduledDate: input.scheduledDate ?? assignment.scheduledDate ?? b.date,
        status: b.trainerId ? "assigned" : assignment.status,
        updatedAt: new Date(),
      })
      .where(eq(workoutAssignmentsTable.id, assignment.id))
      .returning();
  }
  if (resolved.length) {
    await db.insert(workoutItemsTable).values(resolved.map((r) => ({ ...r, assignmentId: assignment!.id })));
  }
  await addTimeline(b.id, `Workout routine saved · ${resolved.length} exercises`, "owner");
  return getWorkoutForBooking(b.bookingNo);
}

export async function completeWorkoutItem(itemId: string, side: "trainer" | "customer", actorLabel: string) {
  const [item] = await db.select().from(workoutItemsTable).where(eq(workoutItemsTable.id, itemId)).limit(1);
  if (!item) throw new Error("not_found");
  const patch = side === "trainer"
    ? { trainerDoneAt: item.trainerDoneAt ?? new Date(), trainerDoneBy: actorLabel }
    : { customerDoneAt: item.customerDoneAt ?? new Date(), customerDoneBy: actorLabel };
  const [row] = await db.update(workoutItemsTable).set(patch).where(eq(workoutItemsTable.id, itemId)).returning();
  return row;
}

export async function addWorkoutError(
  itemId: string,
  trainerUuid: string | null,
  input: { tags: string[]; severity: string; notes?: string },
) {
  const [item] = await db.select().from(workoutItemsTable).where(eq(workoutItemsTable.id, itemId)).limit(1);
  if (!item) throw new Error("not_found");
  const [assignment] = await db.select().from(workoutAssignmentsTable)
    .where(eq(workoutAssignmentsTable.id, item.assignmentId)).limit(1);
  const severity = (input.severity || "minor").toLowerCase();
  const deduction = WORKOUT_SEVERITY_DEDUCTION[severity] ?? 2;
  const [row] = await db.insert(workoutErrorsTable).values({
    itemId,
    bookingId: assignment?.bookingId ?? null,
    trainerId: trainerUuid,
    tags: input.tags.filter((t) => typeof t === "string" && t.trim()).map((t) => t.trim()).slice(0, 12),
    severity,
    deduction,
    notes: input.notes?.trim() || null,
  }).returning();
  return row;
}

/** All workouts for a customer phone (portal history + reports). */
export async function getWorkoutsByPhone(phone: string) {
  const digits = phone.replace(/\D/g, "").slice(-10);
  if (digits.length !== 10) return [];
  const rows = await db.select().from(bookingsTable)
    .where(sql`right(${bookingsTable.customerPhone}, 10) = ${digits}`)
    .orderBy(desc(bookingsTable.createdAt))
    .limit(100);
  if (!rows.length) return [];
  await Promise.all(rows.map((b) => ensureWorkoutFromPlan(b)));
  const map = await fetchWorkoutMaps(rows.map((b) => b.id));
  const svcRows = await db.select({ id: servicesTable.id, slug: servicesTable.slug }).from(servicesTable);
  const svcByUuid = new Map(svcRows.map((s) => [s.id, s.slug]));
  return rows.flatMap((b) => {
    const dto = map.get(b.id);
    return dto ? [{ ...dto, bookingId: b.bookingNo, bookingStatus: b.status, date: b.date, service: svcByUuid.get(b.serviceId) ?? b.serviceId }] : [];
  });
}

/* ------------------------------ workout plan templates ------------------------------ */

export interface WorkoutPlanTemplateRow {
  id: string;
  name: string;
  category: string;
  description: string | null;
  dayCount: number;
  isActive: boolean;
  coverImageUrl: string | null;
  sourcePdfUrl: string | null;
  createdBy: string | null;
  createdAt: Date | null;
  updatedAt: Date | null;
  itemCount?: number;
}

export interface WorkoutPlanItemRow {
  id: string;
  templateId: string;
  position: number;
  exerciseId: string | null;
  name: string;
  category: string;
  subcategory: string | null;
  sets: number | null;
  reps: number | null;
  durationSec: number | null;
  restSec: number | null;
  cues: string | null;
  targetAreas: string[];
  mediaUrl: string | null;
  dayOfWeek: number | null;
  isWarmup: boolean;
  isCoolDown: boolean;
  createdAt: Date | null;
  updatedAt: Date | null;
}

/** All plan templates (active only unless includeInactive). */
export async function listWorkoutPlanTemplates(includeInactive = false): Promise<WorkoutPlanTemplateRow[]> {
  const rows = includeInactive
    ? await db.select().from(workoutPlanTemplatesTable).orderBy(desc(workoutPlanTemplatesTable.createdAt))
    : await db.select().from(workoutPlanTemplatesTable).where(eq(workoutPlanTemplatesTable.isActive, true)).orderBy(desc(workoutPlanTemplatesTable.createdAt));
  const counts = await db
    .select({ templateId: workoutPlanItemsTable.templateId, n: count() })
    .from(workoutPlanItemsTable)
    .groupBy(workoutPlanItemsTable.templateId);
  const byId = new Map(counts.map((c) => [c.templateId, Number(c.n)]));
  return rows.map((r) => ({ ...r, itemCount: byId.get(r.id) ?? 0 }));
}

/** One template with its items. */
export async function getWorkoutPlanTemplate(templateId: string): Promise<{ template: WorkoutPlanTemplateRow; items: WorkoutPlanItemRow[] } | null> {
  const [template] = await db.select().from(workoutPlanTemplatesTable).where(eq(workoutPlanTemplatesTable.id, templateId)).limit(1);
  if (!template) return null;
  const items = await db.select().from(workoutPlanItemsTable).where(eq(workoutPlanItemsTable.templateId, templateId)).orderBy(asc(workoutPlanItemsTable.position));
  return { template, items };
}

export async function createWorkoutPlanTemplate(input: {
  name: string;
  category?: string;
  description?: string;
  dayCount?: number;
  isActive?: boolean;
  coverImageUrl?: string | null;
  sourcePdfUrl?: string | null;
  createdBy?: string | null;
}): Promise<WorkoutPlanTemplateRow> {
  const [row] = await db.insert(workoutPlanTemplatesTable).values({
    name: input.name.trim(),
    category: input.category?.trim() || "General",
    description: input.description?.trim() || null,
    dayCount: input.dayCount ?? 1,
    isActive: input.isActive ?? true,
    coverImageUrl: input.coverImageUrl?.trim() || null,
    sourcePdfUrl: input.sourcePdfUrl?.trim() || null,
    createdBy: input.createdBy || null,
  }).returning();
  return row;
}

export async function updateWorkoutPlanTemplate(templateId: string, patch: Partial<{
  name: string;
  category: string;
  description: string | null;
  dayCount: number;
  isActive: boolean;
  coverImageUrl: string | null;
  sourcePdfUrl: string | null;
}>) {
  const [row] = await db.update(workoutPlanTemplatesTable)
    .set({ ...patch, updatedAt: new Date() })
    .where(eq(workoutPlanTemplatesTable.id, templateId))
    .returning();
  if (!row) throw new Error("not_found");
  return row;
}

export async function deleteWorkoutPlanTemplate(templateId: string): Promise<void> {
  const [row] = await db.delete(workoutPlanTemplatesTable).where(eq(workoutPlanTemplatesTable.id, templateId)).returning({ id: workoutPlanTemplatesTable.id });
  if (!row) throw new Error("not_found");
}

export async function upsertWorkoutPlanItems(templateId: string, items: {
  name: string;
  category?: string;
  subcategory?: string;
  exerciseId?: string | null;
  sets?: number | null;
  reps?: number | null;
  durationSec?: number | null;
  restSec?: number | null;
  cues?: string | null;
  targetAreas?: string[];
  mediaUrl?: string | null;
  dayOfWeek?: number | null;
  isWarmup?: boolean;
  isCoolDown?: boolean;
}[]) {
  // Replace all items for the template
  await db.delete(workoutPlanItemsTable).where(eq(workoutPlanItemsTable.templateId, templateId));
  if (!items.length) return [];
  const out = await db.insert(workoutPlanItemsTable).values(items.map((it, i) => ({
    templateId,
    position: i,
    exerciseId: it.exerciseId ?? null,
    name: it.name.trim(),
    category: it.category?.trim() || "General",
    subcategory: it.subcategory?.trim() || null,
    sets: it.sets ?? null,
    reps: it.reps ?? null,
    durationSec: it.durationSec ?? null,
    restSec: it.restSec ?? null,
    cues: it.cues?.trim() || null,
    targetAreas: it.targetAreas ?? [],
    mediaUrl: it.mediaUrl?.trim() || null,
    dayOfWeek: it.dayOfWeek ?? null,
    isWarmup: it.isWarmup ?? false,
    isCoolDown: it.isCoolDown ?? false,
  }))).returning();
  return out;
}

/** Apply a template to a booking: creates/updates the workout assignment and copies items. */
export async function applyPlanTemplateToBooking(bookingId: string, templateId: string) {
  const b = await getBookingByNoOrId(bookingId);
  if (!b) throw new Error("not_found");
  const dto = await getWorkoutPlanTemplate(templateId);
  if (!dto) throw new Error("template_not_found");
  const { template, items } = dto;

  const [existing] = await db.select().from(workoutAssignmentsTable).where(eq(workoutAssignmentsTable.bookingId, b.id)).limit(1);
  let started = false;
  let existingItems: { id: string; trainerDoneAt: Date | null; customerDoneAt: Date | null }[] = [];
  if (existing) {
    existingItems = await db.select({ id: workoutItemsTable.id, trainerDoneAt: workoutItemsTable.trainerDoneAt, customerDoneAt: workoutItemsTable.customerDoneAt })
      .from(workoutItemsTable).where(eq(workoutItemsTable.assignmentId, existing.id));
    started = existingItems.some((i) => i.trainerDoneAt || i.customerDoneAt);
  }
  if (existing && started) throw new Error("workout_locked");

  let assignmentId: string;
  let assignmentRow: typeof workoutAssignmentsTable.$inferSelect;
  if (existing) {
    if (existingItems.length) {
      await db.delete(workoutItemsTable).where(eq(workoutItemsTable.assignmentId, existing.id));
    }
    [assignmentRow] = await db.update(workoutAssignmentsTable)
      .set({
        title: template.name,
        trainerId: b.trainerId ?? existing.trainerId,
        customerId: b.customerId ?? existing.customerId,
        scheduledDate: existing.scheduledDate ?? b.date,
        status: b.trainerId ? "assigned" : existing.status,
        updatedAt: new Date(),
      })
      .where(eq(workoutAssignmentsTable.id, existing.id))
      .returning();
    assignmentId = assignmentRow.id;
  } else {
    const [a] = await db.insert(workoutAssignmentsTable).values({
      bookingId: b.id,
      customerId: b.customerId ?? null,
      trainerId: b.trainerId ?? null,
      title: template.name,
      status: b.trainerId ? "assigned" : "draft",
      scheduledDate: b.date,
    }).returning();
    assignmentId = a.id;
  }

  if (items.length) {
    await db.insert(workoutItemsTable).values(items.map((it: WorkoutPlanItemRow, i: number) => ({
      assignmentId,
      position: i,
      exerciseId: it.exerciseId,
      name: it.name,
      category: it.category,
      subcategory: it.subcategory,
      sets: it.sets,
      reps: it.reps,
      durationSec: it.durationSec,
      restSec: it.restSec,
      cues: it.cues,
      targetAreas: it.targetAreas,
      mediaUrl: it.mediaUrl,
    })));
  }
  await addTimeline(b.id, `Workout plan applied: ${template.name} · ${items.length} exercises`, "owner");
  return { assignmentId, template };
}


/* ------------------------------ exercise library ------------------------------ */

export async function listExercises(opts: { category?: string; activeOnly?: boolean } = {}) {
  const rows = opts.activeOnly
    ? await db.select().from(exercisesTable).where(eq(exercisesTable.active, true)).orderBy(asc(exercisesTable.category), asc(exercisesTable.name))
    : await db.select().from(exercisesTable).orderBy(asc(exercisesTable.category), asc(exercisesTable.name));
  return opts.category ? rows.filter((r) => r.category === opts.category) : rows;
}

export async function createExercise(input: {
  name: string; category: string; subcategory?: string; targetAreas?: string[];
  description?: string; cues?: string; commonErrors?: string[]; difficulty?: string; mediaUrl?: string;
}) {
  const base = input.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48) || "exercise";
  const existing = await db.select({ slug: exercisesTable.slug }).from(exercisesTable);
  const slugs = new Set(existing.map((e) => e.slug));
  let slug = base;
  let i = 2;
  while (slugs.has(slug)) slug = `${base}-${i++}`;
  const [row] = await db.insert(exercisesTable).values({
    slug,
    name: input.name.trim(),
    category: input.category.trim(),
    subcategory: input.subcategory?.trim() || null,
    targetAreas: input.targetAreas ?? [],
    description: input.description?.trim() || null,
    cues: input.cues?.trim() || null,
    commonErrors: input.commonErrors ?? [],
    difficulty: (input.difficulty || "beginner").toLowerCase(),
    mediaUrl: input.mediaUrl?.trim() || null,
  }).returning();
  return row;
}

export async function updateExercise(id: string, patch: Partial<{
  name: string; category: string; subcategory: string | null; targetAreas: string[];
  description: string | null; cues: string | null; commonErrors: string[]; difficulty: string; mediaUrl: string | null; active: boolean;
}>) {
  const [row] = await db.update(exercisesTable)
    .set({ ...patch, updatedAt: new Date() })
    .where(eq(exercisesTable.id, id))
    .returning();
  if (!row) throw new Error("not_found");
  return row;
}

/** Resolve item → assignment → booking for authz-aware workout mutations. */
export async function getWorkoutItemContext(itemId: string) {
  const [item] = await db.select().from(workoutItemsTable).where(eq(workoutItemsTable.id, itemId)).limit(1);
  if (!item) return null;
  const [assignment] = await db.select().from(workoutAssignmentsTable)
    .where(eq(workoutAssignmentsTable.id, item.assignmentId)).limit(1);
  if (!assignment) return null;
  const booking = assignment.bookingId
    ? (await db.select().from(bookingsTable).where(eq(bookingsTable.id, assignment.bookingId)).limit(1))[0] ?? null
    : null;
  return { item, assignment, booking };
}

/* ---------------------------------- live sessions board ---------------------------------- */

export interface LiveSessionRow {
  id: string;
  bookingNo: string;
  customerName: string;
  serviceId: string;
  trainerId: string | null;
  startedAt: Date | null;
  arrivedAt: Date | null;
  plan: { title: string; detail?: string }[];
  stepsDone: number;
  workoutItems: { id: string; name: string; trainerDoneAt: Date | null; customerDoneAt: Date | null }[];
  trainerDone: number;
  customerDone: number;
  workoutTotal: number;
  qualityScore: number | null;
  qualityFlags: string[];
  plannedMin: number;
  disputeFlag: boolean;
  payoutHold: boolean;
}

/** All bookings currently in service, with counted completed plan steps + workout item dual-verification. */
export async function getLiveSessions(): Promise<LiveSessionRow[]> {
  const rows = await db
    .select()
    .from(bookingsTable)
    .where(eq(bookingsTable.status, "in_service"))
    .orderBy(asc(bookingsTable.startedAt));
  if (!rows.length) return [];

  const ids = rows.map((b) => b.id);
  const [evs, allServices, allTrainers, allReviews] = await Promise.all([
    db
      .select({ bookingId: sessionEventsTable.bookingId })
      .from(sessionEventsTable)
      .where(
        and(
          inArray(sessionEventsTable.bookingId, ids),
          eq(sessionEventsTable.kind, "step_completed")
        )
      ),
    db.select().from(servicesTable),
    db.select().from(trainersTable),
    db.select({ bookingId: reviewsTable.bookingId, rating: reviewsTable.rating }).from(reviewsTable).where(inArray(reviewsTable.bookingId, ids)),
  ]);
  const serviceByUuid = new Map(allServices.map((s) => [s.id, s.slug]));
  const trainerByUuid = new Map(allTrainers.map((t) => [t.id, t.code]));
  const reviewByBooking = new Map<string, number | null>();
  for (const r of allReviews) reviewByBooking.set(r.bookingId, r.rating ?? null);
  const counts = new Map<string, number>();
  for (const e of evs) counts.set(e.bookingId, (counts.get(e.bookingId) ?? 0) + 1);

  // Workout item completion per booking (dual verification).
  const assignments = await db.select().from(workoutAssignmentsTable).where(inArray(workoutAssignmentsTable.bookingId, ids));
  const assignmentByBooking = new Map<string, typeof workoutAssignmentsTable.$inferSelect[]>();
  for (const a of assignments) {
    const list = assignmentByBooking.get(a.bookingId!) ?? [];
    list.push(a);
    assignmentByBooking.set(a.bookingId!, list);
  }
  const assignmentIds = assignments.map((a) => a.id);
  const workoutItemsMap = new Map<string, typeof workoutItemsTable.$inferSelect[]>();
  if (assignmentIds.length) {
    const items = await db.select().from(workoutItemsTable).where(inArray(workoutItemsTable.assignmentId, assignmentIds));
    for (const i of items) {
      const list = workoutItemsMap.get(i.assignmentId!) ?? [];
      list.push(i);
      workoutItemsMap.set(i.assignmentId!, list);
    }
  }

  const itemsByBooking = new Map<string, typeof workoutItemsTable.$inferSelect[]>();
  for (const [bid, asList] of assignmentByBooking) {
    const flat: typeof workoutItemsTable.$inferSelect[] = [];
    for (const a of asList) {
      flat.push(...(workoutItemsMap.get(a.id) ?? []));
    }
    itemsByBooking.set(bid, flat);
  }

  return rows.map((b) => {
    const items = itemsByBooking.get(b.id) ?? [];
    const trainerDone = items.filter((i) => i.trainerDoneAt).length;
    const customerDone = items.filter((i) => i.customerDoneAt).length;
    const dualDone = items.filter((i) => i.trainerDoneAt && i.customerDoneAt).length;
    const base = items.length ? Math.round((dualDone / items.length) * 100) : 100;
    const rating = reviewByBooking.get(b.id) ?? null;
    const flags: string[] = [];
    if (dualDone === 0 && items.length > 0) flags.push("No dual-verified items");
    if (!b.customerConfirmedAt && ["completed", "departed"].includes(b.status ?? "")) flags.push("Not customer-confirmed");
    if (b.disputeFlag) flags.push("Customer dispute — payout held");
    else if (b.payoutHold) flags.push("Payout held");
    const score = Math.max(0, Math.min(100, base));
    return {
      id: b.id,
      bookingNo: b.bookingNo,
      customerName: b.customerName,
      serviceId: serviceByUuid.get(b.serviceId) ?? b.serviceId,
      trainerId: b.trainerId ? trainerByUuid.get(b.trainerId) ?? b.trainerId : null,
      startedAt: b.startedAt,
      arrivedAt: b.arrivedAt,
      plan: (b.planSteps as { title: string; detail?: string }[] | null) ?? [],
      stepsDone: counts.get(b.id) ?? 0,
      workoutItems: items.map((i) => ({
        id: i.id,
        name: i.name,
        trainerDoneAt: i.trainerDoneAt,
        customerDoneAt: i.customerDoneAt,
      })),
      trainerDone,
      customerDone,
      workoutTotal: items.length,
      qualityScore: score,
      qualityFlags: flags,
      plannedMin: b.durationMin,
      disputeFlag: b.disputeFlag ?? false,
      payoutHold: b.payoutHold ?? false,
    };
  });
}

/** Customer confirms they received everything for a completed/departed booking. */
export async function confirmCustomerReceipt(bookingId: string): Promise<boolean> {
  const b = await getBookingByNoOrId(bookingId);
  if (!b) return false;
  if (!["completed", "departed"].includes(b.status ?? "")) return false;
  await updateBooking(b.id, { customerConfirmedAt: new Date() });
  await addTimeline(b.id, "Customer confirmed receipt of session", "customer");
  await pushActivity(`${b.customerName} confirmed session receipt`, "review");
  return true;
}

/** Emergency cancel — trainer or customer cancels an in-service/arrived booking mid-session. */
export async function cancelEmergency(bookingId: string, reason: string, cancelledBy: "trainer" | "customer"): Promise<boolean> {
  const b = await getBookingByNoOrId(bookingId);
  if (!b) return false;
  if (!["arrived", "in_service"].includes(b.status ?? "")) return false;
  const patch: Record<string, unknown> = { status: "cancelled", cancelReason: reason, cancelledBy };
  if (b.paymentStatus === "paid") patch.refundFlag = true;
  await updateBooking(b.id, patch);
  await addTimeline(b.id, `Emergency cancel · ${cancelledBy} · ${reason}${b.paymentStatus === "paid" ? " · refund flagged" : ""}`, cancelledBy);
  await pushActivity(`${b.customerName} · emergency cancel (${cancelledBy})${b.paymentStatus === "paid" ? " · refund flagged" : ""}`, "complaint");
  return true;
}

/** In-app session extension: trainer logs customer-requested overtime at pro-rata pricing. */
export async function extendBookingSession(
  bookingId: string,
  extraMinutes: number,
): Promise<{ ok: boolean; reason?: string; durationMin?: number; pricePaise?: number; extensionPaise?: number }> {
  const b = await getBookingByNoOrId(bookingId);
  if (!b) return { ok: false, reason: "not_found" };
  if (!["arrived", "in_service"].includes(b.status ?? "")) return { ok: false, reason: "bad_status_transition" };
  if (![15, 30].includes(extraMinutes)) return { ok: false, reason: "validation_error" };
  const baseDuration = b.durationMin || 60;
  // Pro-rata on the *undiscounted* session rate so extensions never undercharge.
  const extensionPaise = Math.round((b.pricePaise / baseDuration) * extraMinutes);
  const newPricePaise = b.pricePaise + extensionPaise;
  const newDurationMin = baseDuration + extraMinutes;
  const patch: Record<string, unknown> = { pricePaise: newPricePaise, durationMin: newDurationMin };
  // Keep the end OTP valid for the extended session (plus the same grace).
  if (b.endOtpExpiresAt) {
    patch.endOtpExpiresAt = new Date(new Date(b.endOtpExpiresAt).getTime() + extraMinutes * 60 * 1000);
  }
  await updateBooking(b.id, patch);
  await addSessionEvent(b.id, "session_extended", `Session extended +${extraMinutes} min · ₹${Math.round(extensionPaise / 100)}`, {
    extraMinutes,
    extensionPaise,
    newDurationMin,
    newPricePaise,
  });
  await addTimeline(b.id, `Session extended · +${extraMinutes} min · ₹${Math.round(extensionPaise / 100)} (in-app, pro-rata)`, "trainer");
  await pushActivity(`${b.customerName} · session extended +${extraMinutes} min · ₹${Math.round(extensionPaise / 100)}`, "payment");
  return { ok: true, durationMin: newDurationMin, pricePaise: newPricePaise, extensionPaise };
}

/** Record a trainer's digital acceptance of the current Partner Agreement (gate). */
export async function acceptTrainerAgreementForClerk(
  clerkUserId: string,
  email: string | null,
  meta: { version: string; ip: string; userAgent: string },
): Promise<boolean> {
  const row = await resolveTrainerRowForClerk(clerkUserId, email);
  if (!row) return false;
  await db.update(trainersTable)
    .set({
      agreementVersion: meta.version,
      agreementAcceptedAt: new Date(),
      agreementAcceptedIp: meta.ip,
      agreementUserAgent: meta.userAgent,
    })
    .where(eq(trainersTable.id, row.id));
  // Keep the linked application row in sync for the audit trail.
  if (row.code) {
    await db.update(trainerApplicationsTable)
      .set({
        agreementVersion: meta.version,
        agreementAcceptedAt: new Date(),
        agreementAcceptedIp: meta.ip,
        agreementUserAgent: meta.userAgent,
      })
      .where(sql`${trainerApplicationsTable.code} = ${row.code}`);
  }
  await logAdminAction({
    actorClerkId: clerkUserId,
    actorEmail: email ?? null,
    action: "trainer.agreement.accepted",
    target: row.code ?? row.id,
    detail: `${meta.version} · IP ${meta.ip}`,
  });
  return true;
}

/**
 * Current agreement version for a signed-in trainer (undefined = no trainer
 * row linked; null = row exists but never accepted). Used by the server-side
 * agreement gate in lib/api-server trainerAgreementBlocked().
 */
export async function getTrainerAgreementVersion(clerkUserId: string, email: string | null) {
  const row = await resolveTrainerRowForClerk(clerkUserId, email);
  return row ? (row.agreementVersion ?? null) : undefined;
}

/** Schedule a follow-up for a completed/departed booking. */
export async function scheduleFollowUp(bookingId: string, followUpAt: Date): Promise<boolean> {
  const b = await getBookingByNoOrId(bookingId);
  if (!b) return false;
  if (!["completed", "departed"].includes(b.status ?? "")) return false;
  await updateBooking(b.id, { followUpAt });
  await addTimeline(b.id, `Follow-up scheduled · ${followUpAt.toISOString()}`, "owner");
  await pushActivity(`${b.customerName} · follow-up scheduled`, "message");
  return true;
}

/** Mark a booking's follow-up as done. */
export async function markFollowUpDone(bookingId: string): Promise<boolean> {
  const b = await getBookingByNoOrId(bookingId);
  if (!b) return false;
  await updateBooking(b.id, { followUpDone: true });
  await addTimeline(b.id, "Follow-up completed", "owner");
  return true;
}

/** Mark a booking as a no-show. Flags for refund review if already paid. */
export async function markNoShow(bookingId: string, reason: string): Promise<boolean> {
  const b = await getBookingByNoOrId(bookingId);
  if (!b) return false;
  const patch: Record<string, unknown> = { noShow: true, status: "cancelled", cancelReason: reason, cancelledBy: "owner" };
  if (b.paymentStatus === "paid") patch.refundFlag = true;
  await updateBooking(b.id, patch);
  await addTimeline(b.id, `No-show · ${reason}`, "owner");
  await pushActivity(`${b.customerName} · no-show${b.paymentStatus === "paid" ? " · refund flagged" : ""}`, "complaint");
  return true;
}

/** Flag a booking for refund review. */
export async function markRefundFlag(bookingId: string, flag: boolean): Promise<boolean> {
  const b = await getBookingByNoOrId(bookingId);
  if (!b) return false;
  await updateBooking(b.id, { refundFlag: flag });
  await addTimeline(b.id, flag ? "Refund flagged · owner review needed" : "Refund flag cleared", "owner");
  return true;
}

/** All pending follow-ups (not yet done) for the admin queue. */
export interface FollowUpRow {
  id: string;
  bookingNo: string;
  customerName: string;
  customerPhone: string;
  trainerId: string | null;
  followUpAt: Date | null;
  status: string | null;
  rating: number | null;
}
export async function getFollowUps(): Promise<FollowUpRow[]> {
  const rows = await db
    .select()
    .from(bookingsTable)
    .where(
      and(
        eq(bookingsTable.followUpDone, false),
        isNotNull(bookingsTable.followUpAt),
        lte(bookingsTable.followUpAt, new Date())
      )
    )
    .orderBy(asc(bookingsTable.followUpAt));
  const out: FollowUpRow[] = [];
  for (const b of rows) {
    const [rv] = await db.select({ rating: reviewsTable.rating }).from(reviewsTable).where(eq(reviewsTable.bookingId, b.id)).limit(1);
    out.push({
      id: b.id,
      bookingNo: b.bookingNo,
      customerName: b.customerName,
      customerPhone: b.customerPhone,
      trainerId: b.trainerId,
      followUpAt: b.followUpAt,
      status: b.status,
      rating: rv?.rating ?? null,
    });
  }
  return out;
}

/** Compute a session quality score from dual-verified items, form errors, and customer rating. */
export interface SessionQualityScore {
  bookingId: string;
  bookingNo: string;
  customerName: string;
  score: number; // 0-100
  dualDone: number;
  totalItems: number;
  formDeduction: number;
  rating: number | null;
  flags: string[];
}
export async function computeSessionQuality(bookingId: string): Promise<SessionQualityScore | null> {
  const b = await getBookingByNoOrId(bookingId);
  if (!b) return null;
  const [assignment] = await db.select().from(workoutAssignmentsTable).where(eq(workoutAssignmentsTable.bookingId, b.id)).limit(1);
  const [items, errors, review] = await Promise.all([
    assignment
      ? db.select().from(workoutItemsTable).where(eq(workoutItemsTable.assignmentId, assignment.id))
      : Promise.resolve([]),
    db.select().from(workoutErrorsTable).where(eq(workoutErrorsTable.bookingId, b.id)),
    db.select().from(reviewsTable).where(eq(reviewsTable.bookingId, b.id)).limit(1),
  ]);
  const dualDone = items.filter((i) => i.trainerDoneAt && i.customerDoneAt).length;
  const formDeduction = errors.reduce((a, e) => a + (e.deduction ?? 0), 0);
  const rating = review[0]?.rating ?? null;
  const flags: string[] = [];
  if (dualDone === 0 && items.length > 0) flags.push("No dual-verified items");
  if (formDeduction > 10) flags.push("High form-error deduction");
  if (!b.customerConfirmedAt && ["completed", "departed"].includes(b.status ?? "")) flags.push("Not customer-confirmed");
  if (b.refundFlag) flags.push("Refund flagged");
  const base = items.length ? Math.round((dualDone / items.length) * 100) : 100;
  const score = Math.max(0, Math.min(100, base - formDeduction));
  return {
    bookingId: b.id,
    bookingNo: b.bookingNo,
    customerName: b.customerName,
    score,
    dualDone,
    totalItems: items.length,
    formDeduction,
    rating,
    flags,
  };
}

export async function submitReview(bookingId: string, r: { rating: number; punctuality: number; quality: number; behaviour: number; text?: string; customerImageUrl?: string | null; videoUrl?: string | null; displayName?: string | null }) {
  const b = await getBookingByNoOrId(bookingId);
  if (!b) throw new Error("booking_not_found");
  const existing = (await db.select().from(reviewsTable).where(eq(reviewsTable.bookingId, b.id)).limit(1))[0];
  if (existing) throw new Error("already_reviewed");
  if (!["completed", "departed"].includes(b.status ?? "")) throw new Error("bad_status_transition");
  await db.insert(reviewsTable).values({
    bookingId: b.id,
    rating: r.rating,
    punctuality: r.punctuality,
    quality: r.quality,
    behaviour: r.behaviour,
    text: r.text ?? "",
    customerImageUrl: r.customerImageUrl ?? null,
    videoUrl: r.videoUrl ?? null,
    displayName: r.displayName ?? null,
  });
  await addTimeline(b.id, `Customer review · ${r.rating}★`, "customer");
  await pushActivity(`${b.customerName} left a ${r.rating}★ review`, "review");
}

/** Admin: all reviews with customer details for moderation. */
export interface AdminReviewRow {
  id: string;
  bookingId: string;
  bookingNo: string;
  customerName: string;
  customerPhone: string;
  serviceName: string | null;
  trainerName: string | null;
  rating: number;
  text: string | null;
  customerImageUrl: string | null;
  videoUrl: string | null;
  isFeatured: boolean;
  displayName: string | null;
  createdAt: Date | null;
}

export async function listAdminReviews(): Promise<AdminReviewRow[]> {
  const rows = await db
    .select({
      id: reviewsTable.id,
      bookingId: reviewsTable.bookingId,
      bookingNo: bookingsTable.bookingNo,
      customerName: bookingsTable.customerName,
      customerPhone: bookingsTable.customerPhone,
      serviceName: servicesTable.name,
      trainerName: trainersTable.name,
      rating: reviewsTable.rating,
      text: reviewsTable.text,
      customerImageUrl: reviewsTable.customerImageUrl,
      videoUrl: reviewsTable.videoUrl,
      isFeatured: reviewsTable.isFeatured,
      displayName: reviewsTable.displayName,
      createdAt: reviewsTable.createdAt,
    })
    .from(reviewsTable)
    .innerJoin(bookingsTable, eq(reviewsTable.bookingId, bookingsTable.id))
    .leftJoin(servicesTable, eq(bookingsTable.serviceId, servicesTable.id))
    .leftJoin(trainersTable, eq(bookingsTable.trainerId, trainersTable.id))
    .orderBy(desc(reviewsTable.createdAt));

  return rows;
}

export async function updateReview(id: string, patch: { isFeatured?: boolean; displayName?: string | null }) {
  const [row] = await db.update(reviewsTable)
    .set({ ...patch })
    .where(eq(reviewsTable.id, id))
    .returning();
  if (!row) throw new Error("not_found");
  return row;
}

export async function deleteReview(id: string): Promise<void> {
  const [row] = await db.delete(reviewsTable).where(eq(reviewsTable.id, id)).returning({ id: reviewsTable.id });
  if (!row) throw new Error("not_found");
}

export async function setOrderStatus(id: string, status: "new" | "confirmed" | "delivered") {
  const o = (await db.select().from(ordersTable).where(sql`${ordersTable.orderNo} = ${id} OR ${ordersTable.id}::text = ${id}`).limit(1))[0];
  if (!o) return false;
  await db.update(ordersTable).set({ status }).where(eq(ordersTable.id, o.id));
  return true;
}

export async function checkInRegistration(id: string) {
  const r = (await db.select().from(eventRegistrationsTable).where(sql`${eventRegistrationsTable.regNo} = ${id} OR ${eventRegistrationsTable.id}::text = ${id}`).limit(1))[0];
  if (!r) return false;
  await db.update(eventRegistrationsTable).set({ checkedIn: !r.checkedIn }).where(eq(eventRegistrationsTable.id, r.id));
  return true;
}

export async function updateComplaint(id: string, patch: { status?: "new" | "review" | "assigned" | "resolved" | "closed"; assignee?: string; resolution?: string }) {
  const c = (await db.select().from(complaintsTable).where(sql`${complaintsTable.complaintNo} = ${id} OR ${complaintsTable.id}::text = ${id}`).limit(1))[0];
  if (!c) return false;
  await db.update(complaintsTable).set(patch).where(eq(complaintsTable.id, c.id));
  return true;
}

/* ---------------------------------- complaints ---------------------------------- */

export async function nextComplaintNo() {
  const rows = await db.select({ no: complaintsTable.complaintNo }).from(complaintsTable).where(sql`${complaintsTable.complaintNo} is not null`);
  let max = 0;
  for (const r of rows) {
    const n = parseInt((r.no ?? "").replace("CMP-", ""), 10);
    if (!isNaN(n) && n > max) max = n;
  }
  return `CMP-${String(max + 1).padStart(2, "0")}`;
}

export async function createComplaint(input: { bookingId?: string; name: string; phone: string; category: string; text: string }) {
  const no = await nextComplaintNo();
  const [complaint] = await db.insert(complaintsTable).values({
    complaintNo: no,
    bookingId: input.bookingId || null,
    name: input.name,
    phone: input.phone,
    category: input.category,
    text: input.text,
  }).returning();
  await pushActivity(`Complaint filed · ${input.category} · ${input.name}`, "complaint");
  return complaint;
}

/* ---------------------------------- events ---------------------------------- */

export async function nextRegNo() {
  const rows = await db.select({ no: eventRegistrationsTable.regNo }).from(eventRegistrationsTable).where(sql`${eventRegistrationsTable.regNo} is not null`);
  let max = 2000;
  for (const r of rows) {
    const n = parseInt((r.no ?? "").replace("REG-", ""), 10);
    if (!isNaN(n) && n > max) max = n;
  }
  return `REG-${max + 1}`;
}

export async function registerEvent(input: { eventId: string; name: string; phone: string; category: string; payOnline?: boolean; razorpayOrderId?: string }) {
  // Public pages reference events by slug; internal flows may use the UUID.
  const ev = (await db.select().from(eventsTable).where(or(eq(eventsTable.id, input.eventId), eq(eventsTable.slug, input.eventId))).limit(1))[0];
  if (!ev) throw new Error("event_not_found");
  const regNo = await nextRegNo();
  const [registration] = await db.insert(eventRegistrationsTable).values({
    regNo,
    eventId: ev.id,
    name: input.name,
    phone: normPhone(input.phone),
    category: input.category,
    amountPaise: ev.feePaise,
    method: input.payOnline ? "online" : "UPI",
    razorpayOrderId: input.razorpayOrderId ?? null,
  }).returning();
  await pushActivity(`${input.name} registered & paid ₹${RUB(ev.feePaise)} · ${ev.name}`, "event");
  return registration;
}

export async function getEventByIdOrSlug(idOrSlug: string) {
  const ev = (await db.select().from(eventsTable).where(or(eq(eventsTable.id, idOrSlug), eq(eventsTable.slug, idOrSlug))).limit(1))[0];
  return ev ?? null;
}

/* ---------------------------------- orders ---------------------------------- */

export async function nextOrderNo() {
  const rows = await db.select({ no: ordersTable.orderNo }).from(ordersTable).where(sql`${ordersTable.orderNo} is not null`);
  let max = 500;
  for (const r of rows) {
    const n = parseInt((r.no ?? "").replace("ORD-", ""), 10);
    if (!isNaN(n) && n > max) max = n;
  }
  return `ORD-${max + 1}`;
}

export async function createOrder(input: { name: string; phone: string; items: { id: string; qty: number }[]; payment: string }) {
  const prods = await db.select().from(productsTable);
  const totalPaise = input.items.reduce((s, i) => {
    const p = prods.find((x) => x.slug === i.id);
    return s + (p ? p.pricePaise : 0) * i.qty;
  }, 0);
  const orderNo = await nextOrderNo();
  const [order] = await db.insert(ordersTable).values({
    orderNo,
    name: input.name,
    phone: normPhone(input.phone),
    items: input.items as unknown as Record<string, unknown>,
    totalPaise,
    paymentMethod: input.payment,
  }).returning();
  await pushActivity(`New store order ${orderNo} · ${input.name} · ₹${RUB(totalPaise)}`, "order");
  return order;
}

/* ---------------------------------- campaigns ---------------------------------- */

export async function createCampaign(input: { name: string; audience: string; message: string; count: number; channel: string }) {
  const [campaign] = await db.insert(campaignsTable).values({
    name: input.name,
    audience: input.audience,
    message: input.message,
    count: input.count,
    delivered: Math.max(0, input.count - Math.floor(input.count * 0.03)),
    channel: input.channel,
  }).returning();
  await pushActivity(`${input.channel} campaign "${input.name}" sent to ${input.count} customers`, "message");
  return campaign;
}

/* ---------------------------------- gallery ---------------------------------- */

export async function listGallery() {
  return db.select().from(galleryItemsTable).orderBy(desc(galleryItemsTable.addedAt));
}

export async function createGalleryItem(input: { src: string; caption?: string }) {
  const [item] = await db.insert(galleryItemsTable).values({
    src: input.src,
    caption: input.caption ?? null,
    source: "upload",
  }).returning();
  await pushActivity(`New gallery photo published${input.caption ? ` · ${input.caption}` : ""}`, "gallery");
  return item;
}

export async function deleteGalleryItem(id: string) {
  await db.delete(galleryItemsTable).where(eq(galleryItemsTable.id, id));
}

/* ---------------------------------- trainer applications ---------------------------------- */

export async function nextTrainerCode() {
  const rows = await db.select({ code: trainerApplicationsTable.code }).from(trainerApplicationsTable).where(sql`${trainerApplicationsTable.code} is not null`);
  let max = 10;
  for (const r of rows) {
    const n = parseInt((r.code ?? "").replace("t", ""), 10);
    if (!isNaN(n) && n > max) max = n;
  }
  return `t${max + 1}`;
}

/** Pending-application dedupe: same email (case-insensitive) or same phone digits already applied. */
export async function findPendingTrainerApplication(email: string, phoneDigits: string) {
  const normalizedEmail = email.trim().toLowerCase();
  if (normalizedEmail) {
    const [byEmail] = await db.select({ code: trainerApplicationsTable.code }).from(trainerApplicationsTable)
      .where(and(sql`lower(${trainerApplicationsTable.email}) = ${normalizedEmail}`, eq(trainerApplicationsTable.status, "applied")))
      .limit(1);
    if (byEmail) return byEmail.code;
  }
  if (phoneDigits) {
    const rows = await db.select({ code: trainerApplicationsTable.code, phone: trainerApplicationsTable.phone }).from(trainerApplicationsTable)
      .where(eq(trainerApplicationsTable.status, "applied"));
    const hit = rows.find((r) => (r.phone ?? "").replace(/\D/g, "").slice(-10) === phoneDigits);
    if (hit) return hit.code;
  }
  return null;
}

export async function createTrainerApplication(input: {
  name: string; email: string; phone: string; password: string; role: string;
  specialties: string[]; services: string[]; exp: number; languages: string[];
  areas: string[]; bio: string; gender: "m" | "f"; photo?: string; refCode?: string;
  agreementVersion?: string; agreementAcceptedAt?: Date; agreementAcceptedIp?: string; agreementUserAgent?: string;
}) {
  const code = await nextTrainerCode();
  const [app] = await db.insert(trainerApplicationsTable).values({
    code,
    name: input.name,
    email: input.email,
    phone: input.phone,
    passwordHash: hashPassword(input.password),
    role: input.role,
    specialties: input.specialties,
    serviceSlugs: input.services,
    experienceYears: input.exp,
    languages: input.languages,
    areas: input.areas,
    bio: input.bio,
    gender: input.gender,
    photo: input.photo ?? null,
    refCode: input.refCode ?? null,
    agreementVersion: input.agreementVersion ?? null,
    agreementAcceptedAt: input.agreementAcceptedAt ?? null,
    agreementAcceptedIp: input.agreementAcceptedIp ?? null,
    agreementUserAgent: input.agreementUserAgent ?? null,
    status: "applied",
  }).returning();
  await pushActivity(`New trainer application · ${input.name} · ${input.role}`, "gallery");
  return app;
}

type TrainerApplicationRow = typeof trainerApplicationsTable.$inferSelect;

/**
 * Promote an approved application to a trainers row (idempotent).
 * Self-heal path: some approved applications never got their row (e.g. the
 * decide-time insert ran against a stale deployment), which left the trainer
 * app permanently empty — resolveTrainerRowForClerk returned null and
 * /api/trainer/state 404'd. Re-running promotion here repairs those rows on
 * the trainer's next sign-in instead of requiring a manual DB fix.
 */
async function promoteApprovedApplication(app: TrainerApplicationRow, clerkUserId?: string | null) {
  if (!app.code) return null;
  const [existing] = await db.select().from(trainersTable)
    .where(sql`${trainersTable.code} = ${app.code}`).limit(1);
  if (existing) return existing;
  const [row] = await db.insert(trainersTable).values({
    code: app.code,
    name: app.name,
    gender: app.gender,
    role: app.role,
    specialties: app.specialties,
    serviceSlugs: app.serviceSlugs,
    experienceYears: app.experienceYears,
    languages: app.languages,
    area: (app.areas ?? [])[0] ?? null,
    phone: app.phone,
    color: "#2f7563",
    bio: app.bio,
    photo: app.photo ?? null,
    areas: app.areas ?? [],
    listed: true,
    clerkUserId: clerkUserId ?? app.clerkUserId ?? null,
    agreementVersion: app.agreementVersion ?? null,
    agreementAcceptedAt: app.agreementAcceptedAt ?? null,
    agreementAcceptedIp: app.agreementAcceptedIp ?? null,
    agreementUserAgent: app.agreementUserAgent ?? null,
  }).returning();
  return row ?? null;
}

export async function decideTrainerApplication(id: string, status: "approved" | "rejected", notice?: string) {
  const [app] = await db.update(trainerApplicationsTable)
    .set({ status, notice: status === "rejected" ? (notice ?? null) : null })
    .where(eq(trainerApplicationsTable.code, id))
    .returning();
  if (!app) return false;
  await pushActivity(`Trainer application ${id} ${status}${notice ? ` · ${notice}` : ""}`, "gallery");
  if (status === "approved") {
    // promote to a real trainer row so bookings can be assigned
    await promoteApprovedApplication(app);
  } else if (status === "rejected") {
    await db.delete(trainersTable).where(sql`${trainersTable.code} = ${app.code}`);
  }
  return true;
}

export async function updateTrainerApplication(id: string, patch: {
  name?: string; role?: string; specialties?: string[]; services?: string[];
  exp?: number; languages?: string[]; areas?: string[]; bio?: string; photo?: string;
  phone?: string;
  listed?: boolean; workingHours?: string; payoutUpi?: string; offDuty?: boolean;
  commissionPct?: number; credentials?: string[];
  clerkUserId?: string;
}) {
  const [app] = await db.update(trainerApplicationsTable)
    .set({
      name: patch.name,
      role: patch.role,
      specialties: patch.specialties,
      serviceSlugs: patch.services,
      experienceYears: patch.exp,
      languages: patch.languages,
      areas: patch.areas,
      bio: patch.bio,
      photo: patch.photo,
      phone: patch.phone,
      clerkUserId: patch.clerkUserId ?? undefined,
    })
    .where(eq(trainerApplicationsTable.code, id))
    .returning();
  if (!app) {
    // No application row (e.g. seeded trainer t1–t10) — update the
    // trainers row directly so admin edits still work for seeded profiles.
    const [row] = await db.update(trainersTable)
      .set({
        name: patch.name,
        phone: patch.phone,
        role: patch.role,
        specialties: patch.specialties,
        serviceSlugs: patch.services,
        experienceYears: patch.exp,
        languages: patch.languages,
        areas: patch.areas,
        area: (patch.areas ?? [])[0] ?? undefined,
        bio: patch.bio,
        photo: patch.photo,
        listed: patch.listed,
        workingHours: patch.workingHours,
        payoutUpi: patch.payoutUpi,
        offDuty: patch.offDuty,
        commissionPct: patch.commissionPct != null ? String(patch.commissionPct) : undefined,
        credentials: patch.credentials,
        clerkUserId: patch.clerkUserId ?? undefined,
      })
      .where(sql`${trainersTable.code} = ${id}`)
      .returning();
    return Boolean(row);
  }
  // keep the promoted trainer row in sync
  await db.update(trainersTable)
    .set({
      name: patch.name,
      phone: patch.phone,
      role: patch.role,
      specialties: patch.specialties,
      serviceSlugs: patch.services,
      experienceYears: patch.exp,
      languages: patch.languages,
      area: (patch.areas ?? app.areas ?? [])[0] ?? null,
      areas: patch.areas,
      bio: patch.bio,
      photo: patch.photo,
      listed: patch.listed,
      workingHours: patch.workingHours,
      payoutUpi: patch.payoutUpi,
      offDuty: patch.offDuty,
      commissionPct: patch.commissionPct != null ? String(patch.commissionPct) : undefined,
      credentials: patch.credentials,
    })
    .where(sql`${trainersTable.code} = ${app.code}`);
  await pushActivity(`Trainer profile updated · ${id}`, "gallery");
  return true;
}

export async function findApprovedTrainerByEmail(email: string, password: string) {
  const [app] = await db.select().from(trainerApplicationsTable)
    .where(and(eq(trainerApplicationsTable.email, email), eq(trainerApplicationsTable.status, "approved")))
    .limit(1);
  if (!app) return null;
  if (!verifyPassword(password, app.passwordHash)) return null;
  return app;
}

/** Find an approved trainer application linked to a Clerk user. */
export async function trainerAppByClerkUser(userId: string) {
  const [app] = await db.select().from(trainerApplicationsTable)
    .where(and(
      eq(trainerApplicationsTable.clerkUserId, userId),
      eq(trainerApplicationsTable.status, "approved"),
    ))
    .limit(1);
  return app ?? null;
}


export async function buildAdminState() {
  const [bookings, customers, complaints, regs, orders, campaigns, acts, reviewRows, gallery, applications, allServices, allTrainers, allEvents] = await Promise.all([
    db.select().from(bookingsTable).orderBy(desc(bookingsTable.createdAt)),
    db.select().from(customersTable),
    db.select().from(complaintsTable).orderBy(desc(complaintsTable.createdAt)),
    db.select().from(eventRegistrationsTable).orderBy(desc(eventRegistrationsTable.createdAt)),
    db.select().from(ordersTable).orderBy(desc(ordersTable.createdAt)),
    db.select().from(campaignsTable).orderBy(desc(campaignsTable.createdAt)),
    db.select().from(activityTable).orderBy(desc(activityTable.at)).limit(60),
    db.select().from(reviewsTable),
    db.select().from(galleryItemsTable).orderBy(desc(galleryItemsTable.addedAt)),
    db.select().from(trainerApplicationsTable).orderBy(desc(trainerApplicationsTable.joinedAt)),
    db.select().from(servicesTable),
    db.select().from(trainersTable),
    db.select().from(eventsTable),
  ]);

  const serviceByUuid = new Map(allServices.map((s) => [s.id, s.slug]));
  const trainerByUuid = new Map(allTrainers.map((t) => [t.id, t.code]));
  const eventByUuid = new Map(allEvents.map((e) => [e.id, e.slug ?? e.id]));

  const timelines = await db.select().from(bookingTimelineTable);
  const reviewByBooking = new Map(reviewRows.map((r) => [r.bookingId, r]));
  const statsFor = trainerStats(bookings, reviewRows);
  const workoutMap = await fetchWorkoutMaps(bookings.map((b) => b.id));
  const interestRows = await db.select().from(bookingInterestsTable).orderBy(desc(bookingInterestsTable.createdAt));
  const bookingNoByUuid = new Map(bookings.map((b) => [b.id, b.bookingNo]));
  const trainerByUuidForInterests = new Map(allTrainers.map((t) => [t.id, t]));

  return {
    ready: true,
    activeTrainerId: "t1",
    interests: interestRows.map((i) => ({
      id: i.id,
      bookingId: bookingNoByUuid.get(i.bookingId) ?? i.bookingId,
      trainerId: trainerByUuidForInterests.get(i.trainerId)?.code ?? i.trainerId,
      trainerName: trainerByUuidForInterests.get(i.trainerId)?.name ?? "Trainer",
      status: i.status,
      note: i.note ?? undefined,
      createdAt: ts(i.createdAt) ?? now(),
      decidedAt: ts(i.decidedAt),
    })),
    customers: customers.map((c) => ({
      id: c.code ?? c.id,
      name: c.name,
      phone: c.phoneE164,
      area: c.area ?? "",
      address: c.address ?? "",
      notes: c.notes ?? "",
      joined: ts(c.joinedAt) ?? now(),
    })),
    bookings: bookings.map((b) => {
      const tl = timelines.filter((t) => t.bookingId === b.id).sort((a, x) => new Date(a.at ?? 0).getTime() - new Date(x.at ?? 0).getTime());
      const rv = reviewByBooking.get(b.id);
      return {
        id: b.bookingNo,
        service: serviceByUuid.get(b.serviceId) ?? b.serviceId,
        customerId: b.customerId ?? "",
        name: b.customerName,
        phone: b.customerPhone,
        address: b.address,
        area: b.area,
        mode: b.mode,
        date: b.date,
        time: b.time ? b.time.slice(0, 5) : undefined,
        duration: b.durationMin,
        price: RUB(b.pricePaise),
        discount: RUB(b.discountPaise ?? 0),
        coupon: b.couponCode ?? undefined,
        therapistPref: b.therapistPref,
        sameDay: b.sameDay,
        notes: b.notes ?? "",
        painAreas: b.painAreas ?? [],
        source: b.source,
        status: b.status,
        trainerId: trainerByUuid.get(b.trainerId ?? "") ?? b.trainerId ?? undefined,
        createdAt: ts(b.createdAt) ?? now(),
        timeline: tl.map((t) => ({ at: ts(t.at) ?? now(), label: t.label })),
        arrivedAt: ts(b.arrivedAt),
        startedAt: ts(b.startedAt),
        completedAt: ts(b.completedAt),
        departedAt: ts(b.departedAt),
        report: b.reportChecklist ? { checklist: b.reportChecklist, notes: b.reportNotes ?? "", photos: b.reportPhotos ?? [] } : undefined,
        plan: (b.planSteps as { title: string; detail?: string }[] | null) ?? [],
        workout: workoutMap.get(b.id) ?? synthesizeLegacyWorkout(b),
        review: rv
          ? { rating: rv.rating, punctuality: rv.punctuality, quality: rv.quality, behaviour: rv.behaviour, text: rv.text ?? "", at: ts(rv.createdAt) ?? now() }
          : undefined,
        customerConfirmedAt: ts(b.customerConfirmedAt),
        endedBy: b.endedBy ?? undefined,
        payoutHold: b.payoutHold ?? false,
        disputeFlag: b.disputeFlag ?? false,
        refundFlag: b.refundFlag ?? false,
        noShow: b.noShow ?? false,
        payment: { status: b.paymentStatus, mode: b.paymentMethod },
      };
    }),
    complaints: complaints.map((c) => ({
      id: c.complaintNo ?? c.id,
      bookingId: c.bookingId ?? undefined,
      name: c.name,
      phone: c.phone,
      category: c.category,
      text: c.text,
      status: c.status,
      assignee: c.assignee ?? undefined,
      resolution: c.resolution ?? undefined,
      createdAt: ts(c.createdAt) ?? now(),
    })),
    registrations: regs.map((r) => ({
      id: r.regNo ?? r.id,
      eventId: eventByUuid.get(r.eventId) ?? r.eventId,
      name: r.name,
      phone: r.phone,
      category: r.category,
      amount: RUB(r.amountPaise),
      method: r.method ?? "UPI",
      createdAt: ts(r.createdAt) ?? now(),
      checkedIn: r.checkedIn,
    })),
    orders: orders.map((o) => ({
      id: o.orderNo ?? o.id,
      name: o.name,
      phone: o.phone,
      items: o.items as { id: string; qty: number }[],
      total: RUB(o.totalPaise),
      payment: o.paymentMethod ?? "",
      status: o.status,
      createdAt: ts(o.createdAt) ?? now(),
    })),
    campaigns: campaigns.map((c) => ({
      id: c.id,
      name: c.name,
      audience: c.audience,
      message: c.message,
      count: c.count ?? 0,
      delivered: c.delivered ?? 0,
      at: ts(c.createdAt) ?? now(),
      channel: c.channel ?? "",
    })),
    activity: acts.map((a) => ({ id: a.id, at: ts(a.at) ?? now(), text: a.text, kind: a.kind })),
    gallery: gallery.map((g) => ({
      id: g.id,
      src: g.src,
      caption: g.caption ?? undefined,
      addedAt: ts(g.addedAt) ?? now(),
      source: g.source === "seed" ? "seed" : "upload",
    })),
    trainers: [...applications.map((a) => ({
      id: a.code ?? a.id,
      name: a.name,
      email: a.email,
      phone: a.phone,
      password: "",
      role: a.role,
      specialties: a.specialties,
      services: a.serviceSlugs,
      exp: a.experienceYears,
      languages: a.languages,
      areas: a.areas,
      bio: a.bio,
      gender: (a.gender as "m" | "f") ?? "m",
      photo: a.photo ?? undefined,
      status: a.status as "applied" | "approved" | "rejected",
      notice: a.notice ?? undefined,
      joinedAt: ts(a.joinedAt) ?? now(),
      listed: allTrainers.find((t) => t.code === a.code)?.listed ?? true,
      clerkUserId: a.clerkUserId ?? null,
      refCode: a.refCode ?? undefined,
      agreementVersion: a.agreementVersion ?? undefined,
      agreementAcceptedAt: ts(a.agreementAcceptedAt) ?? undefined,
      agreementAcceptedIp: a.agreementAcceptedIp ?? undefined,
      agreementUserAgent: a.agreementUserAgent ?? undefined,
      commissionPct: Number(allTrainers.find((t) => t.code === a.code)?.commissionPct ?? 60),
      credentials: allTrainers.find((t) => t.code === a.code)?.credentials ?? [],
      rating: (() => { const r = allTrainers.find((t) => t.code === a.code); const st = r ? statsFor(r.id) : undefined; return st?.rating ?? (r ? Number(r.rating ?? 0) || undefined : undefined); })(),
      reviews: (() => { const r = allTrainers.find((t) => t.code === a.code); const st = r ? statsFor(r.id) : undefined; return Math.max(r?.reviewCount ?? 0, st?.reviews ?? 0); })(),
    })),
    // Seeded/direct trainer rows with no application (t1–t10) — unified so
    // the admin directory edits real DB rows, not the static demo list.
    ...allTrainers.filter((t) => !applications.some((a) => a.code === t.code)).map((t) => {
      const m = mapTrainerRow(t);
      const st = statsFor(t.id);
      return { ...m, rating: st.rating ?? m.rating, reviews: Math.max(m.reviews ?? 0, st.reviews) };
    }),
    ],
    offTrainers: allTrainers.filter((t) => t.offDuty).map((t) => t.code ?? t.id),
  };
}

/* ------------------------------ trainer app ------------------------------ */

type TrainerRow = typeof trainersTable.$inferSelect;

/** Map a trainers-table row to the shared TrainerProfile shape. */
function mapTrainerRow(t: TrainerRow) {
  return {
    id: t.code ?? t.id,
    name: t.name,
    email: "",
    phone: t.phone,
    password: "",
    role: t.role,
    specialties: t.specialties ?? [],
    services: t.serviceSlugs,
    exp: t.experienceYears ?? 0,
    languages: t.languages ?? [],
    areas: t.areas?.length ? t.areas : t.area ? [t.area] : [],
    bio: t.bio ?? "",
    gender: (t.gender as "m" | "f") ?? "m",
    photo: t.photo ?? undefined,
    status: "approved" as const,
    joinedAt: now(),
    listed: t.listed,
    clerkUserId: t.clerkUserId ?? null,
    workingHours: t.workingHours,
    payoutUpi: t.payoutUpi ?? null,
    offDuty: t.offDuty,
    rating: Number(t.rating ?? 0) || undefined,
    reviews: t.reviewCount ?? 0,
    commissionPct: Number(t.commissionPct ?? 60),
    credentials: t.credentials ?? [],
    agreementVersion: t.agreementVersion ?? undefined,
    agreementAcceptedAt: t.agreementAcceptedAt ? ts(t.agreementAcceptedAt) : undefined,
    agreementAcceptedIp: t.agreementAcceptedIp ?? undefined,
    agreementUserAgent: t.agreementUserAgent ?? undefined,
  };
}

/** Public (listed) trainers for the Care Team page + booking surfaces. */
export async function listPublicTrainers() {
  const rows = await db.select().from(trainersTable).where(eq(trainersTable.listed, true));
  const [bookingStats, reviewStats] = await Promise.all([
    db.select({ id: bookingsTable.id, trainerId: bookingsTable.trainerId, status: bookingsTable.status }).from(bookingsTable),
    db.select({ bookingId: reviewsTable.bookingId, rating: reviewsTable.rating }).from(reviewsTable),
  ]);
  const statsFor = trainerStats(bookingStats, reviewStats);
  return rows
    .map((t) => {
      const st = statsFor(t.id);
      return {
      id: t.code ?? t.id,
      code: t.code ?? t.id,
      name: t.name,
      gender: (t.gender as "m" | "f") ?? "m",
      role: t.role,
      specialties: t.specialties ?? [],
      services: t.serviceSlugs,
      serviceSlugs: t.serviceSlugs,
      exp: t.experienceYears ?? 0,
      experienceYears: t.experienceYears ?? 0,
      rating: st.rating ?? Number(t.rating ?? 0),
      reviews: Math.max(t.reviewCount ?? 0, st.reviews),
      reviewCount: Math.max(t.reviewCount ?? 0, st.reviews),
      languages: t.languages ?? [],
      area: t.area ?? (t.areas?.[0] ?? ""),
      areas: t.areas?.length ? t.areas : t.area ? [t.area] : [],
      phone: t.phone,
      jobsDone: st.jobsDone > 0 ? st.jobsDone : (t.jobsDone ?? 0),
      offDuty: t.offDuty,
      color: t.color ?? "#2f7563",
      bio: t.bio ?? "",
      photo: t.photo ?? undefined,
      listed: t.listed,
      };
    })
    .sort((a, b) => b.rating - a.rating || b.jobsDone - a.jobsDone);
}

/**
 * Resolve the trainers-table row for a signed-in Clerk user.
 * Chain: trainers.clerk_user_id → approved application link → application
 * email match (self-heals the link for post-approval sign-ups). An approved
 * application with no trainers row yet is promoted on the spot.
 */
export async function resolveTrainerRowForClerk(clerkUserId: string, email?: string | null) {
  const [byClerk] = await db.select().from(trainersTable)
    .where(eq(trainersTable.clerkUserId, clerkUserId)).limit(1);
  if (byClerk) return byClerk;

  const [appByClerk] = await db.select().from(trainerApplicationsTable)
    .where(and(eq(trainerApplicationsTable.clerkUserId, clerkUserId), eq(trainerApplicationsTable.status, "approved")))
    .limit(1);
  if (appByClerk?.code) {
    const [row] = await db.select().from(trainersTable)
      .where(sql`${trainersTable.code} = ${appByClerk.code}`).limit(1);
    if (row) return row;
    // Approved but never promoted to a trainers row (decide-time insert
    // missed): create it now, linked to this Clerk user, instead of 404ing.
    return promoteApprovedApplication(appByClerk, clerkUserId);
  }

  if (email) {
    const [appByEmail] = await db.select().from(trainerApplicationsTable)
      .where(and(sql`lower(${trainerApplicationsTable.email}) = lower(${email})`, eq(trainerApplicationsTable.status, "approved")))
      .limit(1);
    if (appByEmail?.code) {
      const [row] = await db.update(trainersTable)
        .set({ clerkUserId })
        .where(sql`${trainersTable.code} = ${appByEmail.code}`)
        .returning();
      if (row) return row;
      // No trainers row to relink — promote the approved application,
      // linked to this Clerk user (post-approval sign-up with a new account).
      return promoteApprovedApplication(appByEmail, clerkUserId);
    }
  }
  return null;
}

/** Scoped state bundle for the trainer app: own profile + own bookings only. */
export async function buildTrainerState(code: string) {
  const [row] = await db.select().from(trainersTable)
    .where(sql`${trainersTable.code} = ${code}`).limit(1);
  if (!row) return null;

  const [allServices, bookingRows, reviewRows] = await Promise.all([
    db.select().from(servicesTable),
    db.select().from(bookingsTable)
      .where(eq(bookingsTable.trainerId, row.id))
      .orderBy(desc(bookingsTable.createdAt)),
    db.select().from(reviewsTable),
  ]);
  const serviceByUuid = new Map(allServices.map((s) => [s.id, s.slug]));
  const bookingIds = bookingRows.map((b) => b.id);
  const timelines = bookingIds.length
    ? await db.select().from(bookingTimelineTable)
    : [];
  const customerIds = [...new Set(bookingRows.map((b) => b.customerId).filter(Boolean))] as string[];
  const customerRows = customerIds.length
    ? await db.select().from(customersTable)
    : [];
  const reviewByBooking = new Map(reviewRows.map((r) => [r.bookingId, r]));

  // Open requests this trainer can express interest in (privacy-limited:
  // customer name + locality shown; phone, full address, notes and pain
  // areas stay hidden until the admin assigns this trainer).
  const claimableRows = await db.select().from(bookingsTable)
    .where(and(inArray(bookingsTable.status, ["new", "confirmed"]), isNull(bookingsTable.trainerId)))
    .orderBy(desc(bookingsTable.createdAt)).limit(20);
  const claimableIds = claimableRows.map((b) => b.id);
  const myInterests = claimableIds.length
    ? await db.select().from(bookingInterestsTable)
        .where(and(eq(bookingInterestsTable.trainerId, row.id), inArray(bookingInterestsTable.bookingId, claimableIds)))
    : [];
  const myInterestByBooking = new Map(myInterests.map((i) => [i.bookingId, i.status]));
  const claimable = claimableRows.map((b) => ({
    id: b.bookingNo,
    service: serviceByUuid.get(b.serviceId) ?? b.serviceId,
    customerId: "",
    name: b.customerName,
    phone: "",
    address: "",
    area: b.area,
    interestStatus: myInterestByBooking.get(b.id) ?? undefined,
    mode: b.mode,
    date: b.date,
    time: b.time ? b.time.slice(0, 5) : undefined,
    duration: b.durationMin,
    price: RUB(b.pricePaise),
    discount: RUB(b.discountPaise ?? 0),
    coupon: undefined,
    therapistPref: b.therapistPref,
    sameDay: b.sameDay,
    notes: "",
    painAreas: [] as string[],
    source: b.source,
    status: b.status,
    trainerId: undefined,
    createdAt: ts(b.createdAt) ?? now(),
    timeline: [] as { at: number; label: string }[],
    arrivedAt: undefined,
    startedAt: undefined,
    completedAt: undefined,
    departedAt: undefined,
    report: undefined,
    plan: [] as { title: string; detail?: string }[],
    review: undefined,
    payment: { status: b.paymentStatus, mode: b.paymentMethod },
  }));
  const ownStats = trainerStats(bookingRows, reviewRows)(row.id);
  await Promise.all(bookingRows.map((b) => ensureWorkoutFromPlan(b)));
  const workoutMap = await fetchWorkoutMaps(bookingRows.map((b) => b.id));
  const stepEvents = bookingIds.length
    ? await db.select().from(sessionEventsTable)
        .where(and(inArray(sessionEventsTable.bookingId, bookingIds), eq(sessionEventsTable.kind, "step_completed")))
    : [];
  const stepsDoneByBooking = new Map<string, number[]>();
  for (const ev of stepEvents) {
    const idx = (ev.payload as { index?: number } | null)?.index;
    if (typeof idx === "number") {
      const list = stepsDoneByBooking.get(ev.bookingId) ?? [];
      list.push(idx);
      stepsDoneByBooking.set(ev.bookingId, list);
    }
  }

  return {
    ready: true,
    activeTrainerId: code,
    customers: customerRows
      .filter((c) => customerIds.includes(c.id))
      .map((c) => ({
        id: c.code ?? c.id,
        name: c.name,
        phone: c.phoneE164,
        area: c.area ?? "",
        address: c.address ?? "",
        notes: c.notes ?? "",
        joined: ts(c.joinedAt) ?? now(),
      })),
    bookings: [...bookingRows.map((b) => {
      const tl = timelines.filter((t) => t.bookingId === b.id).sort((a, x) => new Date(a.at ?? 0).getTime() - new Date(x.at ?? 0).getTime());
      const rv = reviewByBooking.get(b.id);
      return {
        id: b.bookingNo,
        service: serviceByUuid.get(b.serviceId) ?? b.serviceId,
        customerId: b.customerId ?? "",
        name: b.customerName,
        phone: b.customerPhone,
        address: b.address,
        area: b.area,
        mode: b.mode,
        date: b.date,
        time: b.time ? b.time.slice(0, 5) : undefined,
        duration: b.durationMin,
        price: RUB(b.pricePaise),
        discount: RUB(b.discountPaise ?? 0),
        coupon: b.couponCode ?? undefined,
        therapistPref: b.therapistPref,
        sameDay: b.sameDay,
        notes: b.notes ?? "",
        painAreas: b.painAreas ?? [],
        source: b.source,
        status: b.status,
        trainerId: code,
        createdAt: ts(b.createdAt) ?? now(),
        timeline: tl.map((t) => ({ at: ts(t.at) ?? now(), label: t.label })),
        arrivedAt: ts(b.arrivedAt),
        startedAt: ts(b.startedAt),
        completedAt: ts(b.completedAt),
        departedAt: ts(b.departedAt),
        report: b.reportChecklist ? { checklist: b.reportChecklist, notes: b.reportNotes ?? "", photos: b.reportPhotos ?? [] } : undefined,
        plan: (b.planSteps as { title: string; detail?: string }[] | null) ?? [],
        workout: workoutMap.get(b.id) ?? null,
        stepsDoneIdx: stepsDoneByBooking.get(b.id) ?? [],
        review: rv
          ? { rating: rv.rating, punctuality: rv.punctuality, quality: rv.quality, behaviour: rv.behaviour, text: rv.text ?? "", at: ts(rv.createdAt) ?? now() }
          : undefined,
        customerConfirmedAt: ts(b.customerConfirmedAt),
        endedBy: b.endedBy ?? undefined,
        payoutHold: b.payoutHold ?? false,
        disputeFlag: b.disputeFlag ?? false,
        refundFlag: b.refundFlag ?? false,
        noShow: b.noShow ?? false,
        payment: { status: b.paymentStatus, mode: b.paymentMethod },
      };
    }), ...claimable],
    complaints: [],
    registrations: [],
    orders: [],
    campaigns: [],
    activity: [],
    gallery: [],
    trainers: [{ ...mapTrainerRow(row), rating: ownStats.rating ?? mapTrainerRow(row).rating, reviews: Math.max(mapTrainerRow(row).reviews ?? 0, ownStats.reviews) }],
    offTrainers: row.offDuty ? [code] : [],
  };
}

/**
 * Back-compat: the old instant-claim endpoint now records interest only.
 * Assignment is exclusively the admin's decision (see assignTrainer).
 */
export async function claimTrainerJob(bookingId: string, code: string) {
  await expressTrainerInterest(bookingId, code);
  return true;
}

/** Mark all of a trainer's completed-but-unpaid jobs as paid out. */
export async function markTrainerPaid(code: string) {
  const [tr] = await db.select().from(trainersTable)
    .where(sql`${trainersTable.code} = ${code}`).limit(1);
  if (!tr) throw new Error("trainer_not_found");
  const rows = await db.select().from(bookingsTable)
    .where(and(eq(bookingsTable.trainerId, tr.id), eq(bookingsTable.status, "departed")));
  // Payout lock: never pay held/disputed sessions, and wait for the
  // customer's receipt confirmation (or the 24h auto-release window).
  const payable = rows.filter((b) => {
    if (b.paymentStatus === "paid" || b.paymentStatus === "pending_owner_verification" || b.payoutHold || b.disputeFlag) return false;
    if (b.customerConfirmedAt) return true;
    return b.departedAt != null && Date.now() - new Date(b.departedAt).getTime() > PAYOUT_CONFIRM_WINDOW_MS;
  });
  let totalPaise = 0;
  for (const b of payable) {
    await updateBooking(b.id, { paymentStatus: "paid" });
    totalPaise += b.pricePaise - (b.discountPaise ?? 0);
  }
  await pushActivity(`Payout marked · ${tr.name} · ${payable.length} jobs · ₹${Math.round(totalPaise / 100)}`, "payment");
  return { count: payable.length, totalRupees: Math.round(totalPaise / 100) };
}

/* ---------------------------------- offers ---------------------------------- */

export type OfferRow = typeof offersTable.$inferSelect;

export async function listOffers() {
  return db.select().from(offersTable).orderBy(desc(offersTable.createdAt));
}

/* ---------------------------------- app settings ---------------------------------- */

export async function getSetting(key: string): Promise<Record<string, unknown> | null> {
  const [row] = await db.select({ value: appSettingsTable.value }).from(appSettingsTable).where(eq(appSettingsTable.key, key)).limit(1);
  return row ? (row.value as Record<string, unknown>) : null;
}

export async function setSetting(key: string, value: Record<string, unknown>) {
  const [row] = await db.insert(appSettingsTable).values({ key, value }).onConflictDoUpdate({ target: appSettingsTable.key, set: { value } }).returning();
  return row;
}

export async function isPromoBroadcastEnabled(): Promise<boolean> {
  const s = await getSetting("promo_broadcast");
  return Boolean(s && s.enabled);
}

/* ------------------------------- WhatsApp (free toolkit) ------------------------------- */

export async function getWhatsAppSettings(): Promise<WhatsAppSettings> {
  const stored = await getSetting(WHATSAPP_SETTINGS_KEY).catch(() => null);
  const storedMessages =
    stored && typeof stored.serviceMessages === "object" && stored.serviceMessages !== null
      ? (stored.serviceMessages as Record<string, unknown>)
      : {};
  const serviceMessages: Record<string, string> = {
    ...DEFAULT_WHATSAPP_SETTINGS.serviceMessages,
  };
  for (const [slug, text] of Object.entries(storedMessages)) {
    if (typeof text === "string" && text.trim()) serviceMessages[slug] = text;
  }
  return {
    phone: normalizeWhatsAppNumber(
      typeof stored?.phone === "string" && stored.phone
        ? stored.phone
        : DEFAULT_WHATSAPP_SETTINGS.phone,
    ),
    enabled: typeof stored?.enabled === "boolean" ? stored.enabled : DEFAULT_WHATSAPP_SETTINGS.enabled,
    defaultMessage:
      typeof stored?.defaultMessage === "string" && stored.defaultMessage.trim()
        ? stored.defaultMessage
        : DEFAULT_WHATSAPP_SETTINGS.defaultMessage,
    serviceMessages,
  };
}

export async function saveWhatsAppSettings(value: WhatsAppSettings): Promise<WhatsAppSettings> {
  const clean: WhatsAppSettings = {
    phone: normalizeWhatsAppNumber(value.phone),
    enabled: value.enabled !== false,
    defaultMessage: value.defaultMessage?.trim() || DEFAULT_WHATSAPP_SETTINGS.defaultMessage,
    serviceMessages: Object.fromEntries(
      Object.entries(value.serviceMessages ?? {})
        .map(([slug, text]) => [slug, (text ?? "").trim()])
        .filter(([, text]) => text.length > 0),
    ),
  };
  await setSetting(WHATSAPP_SETTINGS_KEY, clean as unknown as Record<string, unknown>);
  return getWhatsAppSettings();
}

const DEFAULT_WA_TEMPLATES = [
  {
    title: "Price list",
    shortcut: "price",
    body: "Hi {name}! JK Home Fitcare prices: Home Massage ₹899/60 min · Sports Massage ₹1,199/60 min · Physiotherapy ₹799/45 min · Rehab Program ₹4,999. Share your area and we'll confirm a slot.",
  },
  {
    title: "How booking works",
    shortcut: "book",
    body: "Hi {name}! Booking is simple: pick a service, date and time on our website, or reply here with your preferred day. We confirm on WhatsApp, assign a verified trainer, and you get an arrival OTP.",
  },
  {
    title: "Centre address",
    shortcut: "address",
    body: `Hi {name}! Visit us at ${BUSINESS.address}. We are open ${BUSINESS.hours}. Home sessions are available across Rourkela.`,
  },
  {
    title: "Session reminder",
    shortcut: "reminder",
    body: "Hi {name}, this is a reminder of your session with JK Home Fitcare. Reply here if you need to reschedule. Thank you!",
  },
  {
    title: "Feedback request",
    shortcut: "feedback",
    body: "Hi {name}, how was your session with JK Home Fitcare? Your feedback helps others choose a verified trainer. Thank you!",
  },
];

export async function listWhatsAppTemplates() {
  return db.select().from(whatsappTemplatesTable).orderBy(asc(whatsappTemplatesTable.createdAt));
}

/** Seed the starter template library on first use (admin WhatsApp page load). */
export async function ensureDefaultWhatsAppTemplates() {
  const existing = await listWhatsAppTemplates();
  if (existing.length > 0) return existing;
  await db.insert(whatsappTemplatesTable).values(DEFAULT_WA_TEMPLATES);
  return listWhatsAppTemplates();
}

export async function createWhatsAppTemplate(input: { title: string; shortcut?: string | null; body: string }) {
  const [row] = await db
    .insert(whatsappTemplatesTable)
    .values({ title: input.title, shortcut: input.shortcut?.trim() || null, body: input.body })
    .returning();
  return row;
}

export async function updateWhatsAppTemplate(
  id: string,
  patch: { title?: string; shortcut?: string | null; body?: string },
) {
  const [row] = await db
    .update(whatsappTemplatesTable)
    .set({ ...patch, shortcut: patch.shortcut?.trim() || null, updatedAt: new Date() })
    .where(eq(whatsappTemplatesTable.id, id))
    .returning();
  return row ?? null;
}

export async function deleteWhatsAppTemplate(id: string) {
  const [row] = await db
    .delete(whatsappTemplatesTable)
    .where(eq(whatsappTemplatesTable.id, id))
    .returning();
  return Boolean(row);
}

export async function recordWhatsAppClick(source: string) {
  await db.insert(whatsappClicksTable).values({ source });
}

export async function getWhatsAppClickStats() {
  const [totalRows, bySource] = await Promise.all([
    db.select({ n: sql<number>`count(*)::int` }).from(whatsappClicksTable),
    db
      .select({ source: whatsappClicksTable.source, n: sql<number>`count(*)::int` })
      .from(whatsappClicksTable)
      .groupBy(whatsappClicksTable.source)
      .orderBy(desc(sql`count(*)`))
      .limit(20),
  ]);
  return { total: totalRows[0]?.n ?? 0, bySource };
}

/* ---------------------------------- WhatsApp session reports ---------------------------------- */

export interface WhatsAppReportRow {
  id: string;
  bookingId: string;
  customerName: string;
  customerPhone: string;
  trainerName: string;
  serviceName: string;
  sessionDate: string;
  sessionTime: string;
  checklist: string[];
  trainerNotes: string;
  trainerRating: number | null;
  messageText: string;
  status: "pending" | "sent" | "skipped";
  sentAt: string | null;
  createdAt: string | null;
}

export async function listWhatsAppReports(): Promise<WhatsAppReportRow[]> {
  const rows = await db
    .select()
    .from(whatsappReportsTable)
    .orderBy(desc(whatsappReportsTable.createdAt));
  return rows.map((r) => ({
    id: r.id,
    bookingId: r.bookingId,
    customerName: r.customerName,
    customerPhone: r.customerPhone,
    trainerName: r.trainerName,
    serviceName: r.serviceName,
    sessionDate: r.sessionDate,
    sessionTime: r.sessionTime,
    checklist: r.checklist ?? [],
    trainerNotes: r.trainerNotes ?? "",
    trainerRating: r.trainerRating ?? null,
    messageText: r.messageText,
    status: r.status as "pending" | "sent" | "skipped",
    sentAt: r.sentAt ? new Date(r.sentAt).toISOString() : null,
    createdAt: r.createdAt ? new Date(r.createdAt).toISOString() : null,
  }));
}

export async function getDueWhatsAppReports(cadence: "daily" | "weekly" | "monthly"): Promise<WhatsAppReportRow[]> {
  const now = new Date();
  let startOfPeriod: Date;
  if (cadence === "daily") {
    startOfPeriod = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  } else if (cadence === "weekly") {
    const day = now.getDay(); // 0 = Sunday
    startOfPeriod = new Date(now.getFullYear(), now.getMonth(), now.getDate() - day);
  } else {
    // monthly
    startOfPeriod = new Date(now.getFullYear(), now.getMonth(), 1);
  }

  const rows = await db
    .select()
    .from(whatsappReportsTable)
    .where(
      and(
        eq(whatsappReportsTable.status, "pending"),
        gte(whatsappReportsTable.createdAt, startOfPeriod),
      ),
    )
    .orderBy(asc(whatsappReportsTable.createdAt));
  return rows.map((r) => ({
    id: r.id,
    bookingId: r.bookingId,
    customerName: r.customerName,
    customerPhone: r.customerPhone,
    trainerName: r.trainerName,
    serviceName: r.serviceName,
    sessionDate: r.sessionDate,
    sessionTime: r.sessionTime,
    checklist: r.checklist ?? [],
    trainerNotes: r.trainerNotes ?? "",
    trainerRating: r.trainerRating ?? null,
    messageText: r.messageText,
    status: r.status as "pending" | "sent" | "skipped",
    sentAt: r.sentAt ? new Date(r.sentAt).toISOString() : null,
    createdAt: r.createdAt ? new Date(r.createdAt).toISOString() : null,
  }));
}

export async function createWhatsAppReport(input: {
  bookingId: string;
  customerName: string;
  customerPhone: string;
  trainerName: string;
  serviceName: string;
  sessionDate: string;
  sessionTime: string;
  checklist: string[];
  trainerNotes: string;
  trainerRating: number | null;
  messageText: string;
}) {
  const [row] = await db
    .insert(whatsappReportsTable)
    .values({
      bookingId: input.bookingId,
      customerName: input.customerName,
      customerPhone: input.customerPhone,
      trainerName: input.trainerName,
      serviceName: input.serviceName,
      sessionDate: input.sessionDate,
      sessionTime: input.sessionTime,
      checklist: input.checklist,
      trainerNotes: input.trainerNotes,
      trainerRating: input.trainerRating,
      messageText: input.messageText,
      status: "pending",
    })
    .returning();
  return row;
}

export async function markWhatsAppReportSent(reportId: string) {
  const [row] = await db
    .update(whatsappReportsTable)
    .set({ status: "sent", sentAt: new Date() })
    .where(eq(whatsappReportsTable.id, reportId))
    .returning();
  return row ?? null;
}

export async function generateWhatsAppReportMessage(input: {
  customerName: string;
  trainerName: string;
  serviceName: string;
  sessionDate: string;
  sessionTime: string;
  checklist: string[];
  trainerNotes: string;
  trainerRating: number | null;
  template?: string | null;
}) {
  const template = input.template ||
    `Hi {customer_name}, your JK Home Fitcare session on {session_date} at {session_time} with {trainer_name} ({service_name}) is complete.\n\n✅ Trainer marked complete:\n{checklist}\n\n📝 Trainer notes: {trainer_notes}\n⭐ Rating: {trainer_rating}/5\n\nThank you for choosing JK Home Fitcare!`;

  const checklistText = input.checklist.length
    ? input.checklist.map((c) => `• ${c}`).join("\n")
    : "General session completed";
  const ratingText = input.trainerRating != null ? `${input.trainerRating}/5` : "Not rated";

  return template
    .replace(/{customer_name}/g, input.customerName)
    .replace(/{trainer_name}/g, input.trainerName)
    .replace(/{service_name}/g, input.serviceName)
    .replace(/{session_date}/g, input.sessionDate)
    .replace(/{session_time}/g, input.sessionTime)
    .replace(/{checklist}/g, checklistText)
    .replace(/{trainer_notes}/g, input.trainerNotes || "(none)")
    .replace(/{trainer_rating}/g, ratingText);
}

/** Opted-in customers with their most recent booked service, for broadcast segmentation. */
export async function listWhatsAppSubscribers(): Promise<WhatsAppSubscriber[]> {
  const opted = await db
    .select()
    .from(customersTable)
    .where(eq(customersTable.whatsappOptIn, true))
    .orderBy(asc(customersTable.name));
  if (opted.length === 0) return [];

  const ids = opted.map((c) => c.id);
  const [bookingRows, svcRows] = await Promise.all([
    db
      .select({
        customerId: bookingsTable.customerId,
        serviceId: bookingsTable.serviceId,
        createdAt: bookingsTable.createdAt,
      })
      .from(bookingsTable)
      .where(inArray(bookingsTable.customerId, ids))
      .orderBy(desc(bookingsTable.createdAt)),
    db.select({ id: servicesTable.id, slug: servicesTable.slug }).from(servicesTable),
  ]);
  const slugById = new Map(svcRows.map((s) => [s.id, s.slug]));
  const lastByCustomer = new Map<string, { slug: string | null; at: Date | null }>();
  for (const b of bookingRows) {
    if (!b.customerId || lastByCustomer.has(b.customerId)) continue;
    lastByCustomer.set(b.customerId, {
      slug: slugById.get(b.serviceId) ?? null,
      at: b.createdAt ?? null,
    });
  }

  return opted.map((c) => {
    const last = lastByCustomer.get(c.id);
    return {
      id: c.id,
      name: c.name,
      phone: c.phoneE164,
      area: c.area,
      lastServiceSlug: last?.slug ?? null,
      lastBookingAt: last?.at ? new Date(last.at).toISOString() : null,
      optInAt: c.whatsappOptInAt ? new Date(c.whatsappOptInAt).toISOString() : null,
    };
  });
}

/** WhatsApp broadcast sends logged from the admin panel (existing campaigns table). */
export async function listWhatsAppCampaigns() {
  const rows = await db
    .select()
    .from(campaignsTable)
    .where(eq(campaignsTable.channel, "WhatsApp"))
    .orderBy(desc(campaignsTable.createdAt))
    .limit(20);
  return rows.map((c) => ({
    id: c.id,
    name: c.name,
    audience: c.audience,
    message: c.message,
    count: c.count,
    createdAt: c.createdAt ? new Date(c.createdAt).toISOString() : null,
  }));
}

export interface PublicPromo {
  id: string;
  title: string;
  subtitle?: string;
  style: string;
  couponCode?: string;
  discountLabel?: string;
  linkHref: string;
}

/** Active promos for the public popup/broadcast surface (only when owner has broadcast ON). */
export async function listPublicPromos(): Promise<{ enabled: boolean; promos: PublicPromo[] }> {
  const enabled = await isPromoBroadcastEnabled();
  if (!enabled) return { enabled: false, promos: [] };

  const nowDate = new Date();
  const rows = await db.select().from(offersTable).where(and(eq(offersTable.active, true), or(isNull(offersTable.startsAt), lte(offersTable.startsAt, nowDate)), or(isNull(offersTable.endsAt), gte(offersTable.endsAt, nowDate))));
  const promos: PublicPromo[] = rows.map((o) => {
    const flat = Number(o.discountFlatPaise ?? 0);
    const pct = Number(o.discountPct ?? 0);
    const discountLabel =
      flat > 0 ? `₹${(flat / 100).toLocaleString("en-IN")} off` : pct > 0 ? `${pct}% off` : undefined;
    return {
      id: o.id,
      title: o.title,
      subtitle: o.subtitle ?? undefined,
      style: o.style ?? "bar",
      couponCode: o.couponCode ?? undefined,
      discountLabel,
      linkHref: o.linkHref ?? "/book",
    };
  });
  return { enabled, promos };
}

export async function getActiveOffers() {
  const nowDate = new Date();
  return db
    .select()
    .from(offersTable)
    .where(
      and(
        eq(offersTable.active, true),
        or(
          isNull(offersTable.startsAt),
          sql`${offersTable.startsAt} <= ${nowDate}`
        ),
        or(
          isNull(offersTable.endsAt),
          sql`${offersTable.endsAt} >= ${nowDate}`
        )
      )
    )
    .orderBy(asc(offersTable.sortOrder), desc(offersTable.createdAt));
}

export async function createOffer(input: {
  title: string; subtitle?: string; style?: "bar" | "hero" | "card";
  imageUrl?: string; couponCode?: string; discountPct?: number; discountFlatPaise?: number;
  linkHref?: string; startsAt?: string; endsAt?: string; active?: boolean; sortOrder?: number;
}) {
  const [offer] = await db.insert(offersTable).values({
    title: input.title,
    subtitle: input.subtitle ?? null,
    style: input.style ?? "bar",
    imageUrl: input.imageUrl ?? null,
    couponCode: input.couponCode ?? null,
    discountPct: input.discountPct != null ? String(input.discountPct) : "0",
    discountFlatPaise: input.discountFlatPaise ?? 0,
    linkHref: input.linkHref ?? "/book",
    startsAt: input.startsAt ? new Date(input.startsAt) : null,
    endsAt: input.endsAt ? new Date(input.endsAt) : null,
    active: input.active ?? false,
    sortOrder: input.sortOrder ?? 0,
  }).returning();
  await pushActivity(`New offer created · ${input.title}`, "message");
  return offer;
}

export async function updateOffer(id: string, patch: Partial<Omit<OfferRow, "id" | "createdAt" | "impressions" | "clicks">>) {
  const [offer] = await db.update(offersTable).set(patch).where(eq(offersTable.id, id)).returning();
  return offer ?? null;
}

export async function deleteOffer(id: string) {
  await db.delete(offersTable).where(eq(offersTable.id, id));
}

export async function bumpOfferCounters(id: string, kind: "impressions" | "clicks") {
  await db.update(offersTable)
    .set({ [kind]: sql`${offersTable[kind]} + 1` })
    .where(eq(offersTable.id, id));
}

/* ---------------------------------- posts (news/blog) ---------------------------------- */

export type PostRow = typeof postsTable.$inferSelect;

export async function listPosts() {
  return db.select().from(postsTable).orderBy(desc(postsTable.createdAt));
}

export async function listPublishedPosts() {
  return db.select().from(postsTable).where(eq(postsTable.published, true)).orderBy(desc(postsTable.publishedAt));
}

const slugify = (s: string) =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);

export async function createPost(input: {
  title: string; tag?: string; excerpt?: string; body?: string; imageUrl?: string; published?: boolean;
}) {
  const [post] = await db.insert(postsTable).values({
    slug: slugify(input.title) + "-" + Date.now().toString(36),
    title: input.title,
    tag: input.tag ?? null,
    excerpt: input.excerpt ?? null,
    body: input.body ?? null,
    imageUrl: input.imageUrl ?? null,
    published: input.published ?? false,
    publishedAt: input.published ? new Date() : null,
  }).returning();
  await pushActivity(`Post published · ${input.title}`, "message");
  return post;
}

export async function updatePost(id: string, patch: Partial<Omit<PostRow, "id" | "createdAt" | "slug">>) {
  const set: Record<string, unknown> = { ...patch };
  if (patch.published === true) set.publishedAt = new Date();
  const [post] = await db.update(postsTable).set(set).where(eq(postsTable.id, id)).returning();
  return post ?? null;
}

export async function deletePost(id: string) {
  await db.delete(postsTable).where(eq(postsTable.id, id));
}

/* ---------------------------------- coupons ---------------------------------- */

export type CouponRow = typeof couponsTable.$inferSelect;

export async function createCoupon(input: { code: string; discountPct: number; maxUses?: number }) {
  const [coupon] = await db.insert(couponsTable).values({
    code: input.code.toUpperCase(),
    discountPct: String(input.discountPct),
    maxUses: input.maxUses ?? null,
  }).returning();
  return coupon;
}

export async function bulkCreateCoupons(prefix: string, count: number, discountPct: number, maxUses?: number): Promise<CouponRow[]> {
  const codes: string[] = [];
  for (let i = 0; i < count; i++) {
    const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
    codes.push(`${prefix.toUpperCase()}${rand}`);
  }
  const rows = await db.insert(couponsTable)
    .values(codes.map((code) => ({ code, discountPct: String(discountPct), maxUses: maxUses ?? null })))
    .onConflictDoNothing()
    .returning();
  await pushActivity(`Bulk generated ${rows.length} coupon codes (${prefix}*)`, "message");
  return rows;
}

export async function toggleCoupon(code: string, active: boolean) {
  const [coupon] = await db.update(couponsTable).set({ active }).where(eq(couponsTable.code, code)).returning();
  return coupon ?? null;
}

export async function deleteCoupon(code: string) {
  await db.delete(couponsTable).where(eq(couponsTable.code, code));
}


/* ---------------------------------- likes ---------------------------------- */

export type LikeRow = typeof likesTable.$inferSelect;

export async function toggleLike(input: {
  visitorId: string;
  targetType: "service" | "trainer";
  targetId: string;
}): Promise<{ liked: boolean; count: number }> {
  const existing = await db.select().from(likesTable)
    .where(and(
      eq(likesTable.visitorId, input.visitorId),
      eq(likesTable.targetType, input.targetType),
      eq(likesTable.targetId, input.targetId),
    ))
    .limit(1);
  if (existing[0]) {
    await db.delete(likesTable)
      .where(and(
        eq(likesTable.visitorId, input.visitorId),
        eq(likesTable.targetType, input.targetType),
        eq(likesTable.targetId, input.targetId),
      ));
    return { liked: false, count: await likeCount(input.targetType, input.targetId) };
  }
  await db.insert(likesTable).values({
    visitorId: input.visitorId,
    targetType: input.targetType,
    targetId: input.targetId,
  });
  return { liked: true, count: await likeCount(input.targetType, input.targetId) };
}

export async function getLikesByVisitor(visitorId: string) {
  return db.select().from(likesTable).where(eq(likesTable.visitorId, visitorId));
}

export async function likeCount(targetType: string, targetId: string): Promise<number> {
  const [{ count: c }] = await db.select({ count: count() }).from(likesTable)
    .where(and(eq(likesTable.targetType, targetType), eq(likesTable.targetId, targetId)));
  return Number(c ?? 0);
}

export async function searchCustomers(q: string) {
  return db.select().from(customersTable)
    .where(or(
      ilike(customersTable.name, `%${q}%`),
      ilike(customersTable.phoneE164, `%${q}%`),
      ilike(customersTable.area, `%${q}%`),
    ))
    .limit(20);
}

export async function searchTrainers(q: string) {
  return db.select().from(trainersTable)
    .where(or(
      ilike(trainersTable.name, `%${q}%`),
      ilike(trainersTable.role, `%${q}%`),
      ilike(trainersTable.area, `%${q}%`),
    ))
    .limit(20);
}
