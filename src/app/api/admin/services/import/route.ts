import { db } from "@/db/index";
import { services as servicesTable } from "@/db/schema";
import { err, ok, readJson, requireRoleGate, unpackError } from "@/lib/api-server";
import { revalidateCatalog } from "@/lib/catalog-revalidate";
import { SERVICE_CATEGORIES } from "@/lib/data";
import { inArray } from "drizzle-orm";
import { z } from "zod";

export const dynamic = "force-dynamic";

const serviceRowSchema = z.object({
  slug: z.string().min(2).max(80),
  name: z.string().min(2).max(100),
  tagline: z.string().min(2).max(200),
  emoji: z.string().max(16).optional().default(""),
  pricePaise: z.coerce.number().int().min(0),
  durationMin: z.coerce.number().int().min(5).max(480),
  modes: z.array(z.enum(["home", "centre", "hospital"])).min(1),
  imageUrl: z.string().trim().max(600).optional().transform((v) => (v && (v.startsWith("https://") || v.startsWith("/")) ? v : "")),
  description: z.string().min(10),
  includes: z.array(z.string()).min(1),
  benefits: z.array(z.string()).min(1),
  checklist: z.array(z.string()).min(1),
  badge: z.string().max(40).nullable().optional(),
  category: z.enum(SERVICE_CATEGORIES as [string, ...string[]]).optional().default("Therapy"),
  isOffer: z.boolean().optional().default(false),
  active: z.boolean().optional().default(true),
});

const importSchema = z.object({
  rows: z.array(z.unknown()).min(1).max(500),
  dryRun: z.boolean().optional().default(false),
});

/**
 * POST /api/admin/services/import — bulk service import (owner only).
 *
 * Safety contract:
 *  - The whole batch is validated up front; any invalid row aborts the
 *    import (nothing is written).
 *  - Never truncates/deletes: rows are upserted by slug
 *    (INSERT … ON CONFLICT (slug) DO UPDATE) inside one transaction.
 *  - dryRun=true returns the create/update diff without writing anything,
 *    for pre-upload diffing in tooling.
 */
export async function POST(request: Request) {
  const gate = await requireRoleGate("owner");
  if (gate.response) return gate.response;

  const parsed = importSchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", parsed.error.issues[0]?.message ?? "Invalid import payload");

  const rows: z.infer<typeof serviceRowSchema>[] = [];
  for (const [i, raw] of parsed.data.rows.entries()) {
    const row = serviceRowSchema.safeParse(raw);
    if (!row.success) {
      return err("validation_error", `Row ${i + 1} (${(raw as { slug?: string })?.slug ?? "unknown"}): ${row.error.issues[0]?.message ?? "invalid"}`);
    }
    rows.push(row.data);
  }
  const slugs = rows.map((r) => r.slug);
  if (new Set(slugs).size !== slugs.length) {
    return err("validation_error", "Duplicate slug in import batch");
  }

  try {
    const existing = slugs.length
      ? await db.select({ slug: servicesTable.slug }).from(servicesTable).where(inArray(servicesTable.slug, slugs))
      : [];
    const existingSlugs = new Set(existing.map((e) => e.slug));
    const diff = rows.map((r) => ({ slug: r.slug, action: existingSlugs.has(r.slug) ? "update" : "create" as const }));

    if (parsed.data.dryRun) {
      return ok({ dryRun: true, counts: { create: diff.filter((d) => d.action === "create").length, update: diff.filter((d) => d.action === "update").length }, diff });
    }

    const persisted = await db.transaction(async (tx) => {
      const out = [];
      for (const r of rows) {
        const [row] = await tx
          .insert(servicesTable)
          .values({ ...r, imageUrl: r.imageUrl ?? "", updatedAt: new Date() })
          .onConflictDoUpdate({
            target: servicesTable.slug,
            set: {
              name: r.name,
              tagline: r.tagline,
              emoji: r.emoji,
              pricePaise: r.pricePaise,
              durationMin: r.durationMin,
              modes: r.modes,
              imageUrl: r.imageUrl ?? "",
              description: r.description,
              includes: r.includes,
              benefits: r.benefits,
              checklist: r.checklist,
              badge: r.badge ?? null,
              category: r.category,
              isOffer: r.isOffer,
              active: r.active,
              updatedAt: new Date(),
            },
          })
          .returning();
        out.push(row);
      }
      return out;
    });

    revalidateCatalog();

    return ok({
      dryRun: false,
      counts: { create: diff.filter((d) => d.action === "create").length, update: diff.filter((d) => d.action === "update").length, total: persisted.length },
      diff,
      services: persisted,
    }, 201);
  } catch (e) {
    return unpackError(e);
  }
}
