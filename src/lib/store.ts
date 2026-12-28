"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { BStatus, COUPONS, EVENTS, GALLERY, Mode, PRODUCTS, SERVICES, Trainer, TRAINERS } from "./data";
import { addDays, ymd } from "./utils";

export interface Customer {
  id: string;
  name: string;
  phone: string;
  area: string;
  address: string;
  notes: string;
  joined: number;
}

export interface Review {
  rating: number;
  punctuality: number;
  quality: number;
  behaviour: number;
  text: string;
  at: number;
}

export interface Booking {
  id: string;
  service: string;
  customerId: string;
  name: string;
  phone: string;
  address: string;
  area: string;
  mode: Mode;
  date: string;
  time: string;
  duration: number;
  price: number;
  discount: number;
  coupon?: string;
  therapistPref: "any" | "male" | "female";
  sameDay: boolean;
  notes: string;
  painAreas: string[];
  source: "website" | "whatsapp" | "phone";
  status: BStatus;
  trainerId?: string;
  /** Open-request pool only: this trainer's interest state. */
  interestStatus?: string;
  otp: string;
  createdAt: number;
  timeline: { at: number; label: string }[];
  arrivedAt?: number;
  startedAt?: number;
  completedAt?: number;
  departedAt?: number;
  report?: { checklist: string[]; notes: string; photos?: string[] };
  stepsDoneIdx?: number[];
  review?: Review;
  customerConfirmedAt?: number;
  /** Separate end-of-session OTP (demo: plain, mirrors the http DTO rule —
   *  only meaningful/customer-visible while in_service). */
  endOtp?: string;
  endOtpExpiresAt?: number;
  endedBy?: string;
  payoutHold?: boolean;
  disputeFlag?: boolean;
  cancelReason?: string;
  cancelledBy?: string;
  followUpAt?: number;
  followUpDone?: boolean;
  noShow?: boolean;
  refundFlag?: boolean;
  termsVersion?: string;
  termsAcceptedAt?: number;
  privacyConsentAt?: number;
  termsIp?: string;
  termsUserAgent?: string;
  privacyVersion?: string;
  payment: { status: "pending" | "paid"; mode: "cash" | "upi" | "online" | "none" };
  plan?: { title: string; detail?: string }[];
  visitToken?: string;
  workout?: WorkoutDto | null;
  /** Guest → account linking fields (populated at booking time / post-sign-up). */
  guestId?: string;
  email?: string;
  clerkUserId?: string;
  isGuest?: boolean;
}

export interface WorkoutItemRow {
  id: string;
  exerciseId?: string | null;
  name: string;
  category: string;
  subcategory?: string | null;
  position: number;
  sets?: number | null;
  reps?: number | null;
  durationSec?: number | null;
  restSec?: number | null;
  cues?: string | null;
  targetAreas: string[];
  mediaUrl?: string | null;
  trainerDoneAt?: number | null;
  customerDoneAt?: number | null;
  status: "pending" | "trainer_done" | "customer_done" | "dual_verified";
}

export interface WorkoutErrorRow {
  id: string;
  itemId: string;
  tags: string[];
  severity: string;
  deduction: number;
  notes?: string | null;
  createdAt?: number;
}

export interface WorkoutDto {
  id: string;
  title: string;
  status: string;
  scheduledDate?: string | null;
  items: WorkoutItemRow[];
  errors: WorkoutErrorRow[];
  score: { formScore: number; adherencePct: number; totalDeduction: number; dualDone: number; total: number };
}

export interface Complaint {
  id: string;
  bookingId?: string;
  name: string;
  phone: string;
  category: string;
  text: string;
  status: "new" | "review" | "assigned" | "resolved" | "closed";
  assignee?: string;
  resolution?: string;
  createdAt: number;
}

export interface Registration {
  id: string;
  eventId: string;
  name: string;
  phone: string;
  category: string;
  amount: number;
  method: string;
  createdAt: number;
  checkedIn: boolean;
}

export interface Order {
  id: string;
  name: string;
  phone: string;
  items: { id: string; qty: number }[];
  total: number;
  payment: string;
  status: "new" | "confirmed" | "delivered";
  createdAt: number;
}

export interface Campaign {
  id: string;
  name: string;
  audience: string;
  message: string;
  count: number;
  delivered: number;
  at: number;
  channel: string;
}

export interface Activity {
  id: string;
  at: number;
  text: string;
  kind: "booking" | "assign" | "arrive" | "start" | "complete" | "review" | "complaint" | "payment" | "event" | "message" | "order" | "gallery";
}

export interface GalleryItem {
  id: string;
  src: string;
  caption?: string;
  addedAt: number;
  source: "seed" | "upload";
}

export interface TrainerProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  password: string;
  role: string;
  specialties: string[];
  services: string[];
  exp: number;
  languages: string[];
  areas: string[];
  bio: string;
  gender: "m" | "f";
  photo?: string;
  status: "applied" | "approved" | "rejected";
  notice?: string;
  joinedAt: number;
  // DB-backed profile extras (http mode; optional in demo)
  listed?: boolean;
  clerkUserId?: string | null;
  workingHours?: string;
  payoutUpi?: string | null;
  offDuty?: boolean;
  rating?: number;
  reviews?: number;
  commissionPct?: number;
  credentials?: string[];
  refCode?: string;
  agreementVersion?: string;
  agreementAcceptedAt?: number;
  agreementAcceptedIp?: string;
  agreementUserAgent?: string;
}

export interface Like {
  id: string;
  visitorId: string;
  targetType: "service" | "trainer";
  targetId: string;
  createdAt: number;
}

export interface BookingInterest {
  id: string;
  /** Booking number (JK-…) in http mode. */
  bookingId: string;
  /** Trainer code (t1, T-…) in http mode. */
  trainerId: string;
  trainerName?: string;
  status: string;
  note?: string;
  createdAt: number;
  decidedAt?: number;
}

export interface State {
  ready: boolean;
  activeTrainerId: string;
  interests?: BookingInterest[];
  customers: Customer[];
  bookings: Booking[];
  complaints: Complaint[];
  registrations: Registration[];
  orders: Order[];
  campaigns: Campaign[];
  activity: Activity[];
  offTrainers: string[];
  gallery: GalleryItem[];
  trainers: TrainerProfile[];
  likes: Like[];
}

const KEY = "jk-demo-v3";
const MIN = 60000;
const HOUR = 3600000;

function uid(p: string) {
  return p + Math.random().toString(36).slice(2, 8).toUpperCase();
}

function svc(id: string) {
  return SERVICES.find((s) => s.id === id)!;
}

function makeSeed(now: number): State {
  const today = new Date(now);
  const T = ymd(today);
  const Y = ymd(addDays(today, -1));
  const TM = ymd(addDays(today, 1));

  const customers: Customer[] = [
    { id: "C-101", name: "Sneha Patra", phone: "+91 98240 11001", area: "Sector 5", address: "Flat 4B, Sunrise Apartments, Sector 5", notes: "Prefers female therapist", joined: now - 90 * 24 * HOUR },
    { id: "C-102", name: "Ashok Rath", phone: "+91 98240 11002", area: "Civil Township", address: "House 17, Civil Township", notes: "Father post knee-surgery", joined: now - 70 * 24 * HOUR },
    { id: "C-103", name: "Lipsa Nayak", phone: "+91 98240 11003", area: "Udit Nagar", address: "22/A Udit Nagar", notes: "Son trains cricket", joined: now - 40 * 24 * HOUR },
    { id: "C-104", name: "Bhaskar Sahoo", phone: "+91 98240 11004", area: "Chhend Colony", address: "Lane 3, Chhend Colony", notes: "", joined: now - 30 * 24 * HOUR },
    { id: "C-105", name: "Rina Mohapatra", phone: "+91 98240 11005", area: "Sector 7", address: "B-12, Sector 7", notes: "Back pain, desk job", joined: now - 12 * 24 * HOUR },
    { id: "C-106", name: "Mahesh Dehury", phone: "+91 98240 11006", area: "Koel Nagar", address: "Koel Nagar Main Road", notes: "Enquired about rehab programme", joined: now - 1 * HOUR },
    { id: "C-107", name: "Pooja Singh", phone: "+91 98240 11007", area: "Panposh", address: "Panposh Colony, H-3", notes: "", joined: now - 3 * HOUR },
    { id: "C-108", name: "Tapan Behera", phone: "+91 98240 11008", area: "Basanti Colony", address: "Basanti Colony, Lane 5", notes: "Football player, knee strain", joined: now - 20 * 24 * HOUR },
  ];

  const mk = (o: Partial<Booking> & { id: string; service: string; customerId: string; date: string; time: string; status: BStatus }): Booking => {
    const c = customers.find((x) => x.id === o.customerId)!;
    const s = svc(o.service);
    const booking = {
      name: c.name, phone: c.phone, address: c.address, area: c.area, mode: s.modes[0], duration: s.duration,
      price: s.price, discount: 0, therapistPref: "any", sameDay: false, notes: "", painAreas: [], source: "website",
      otp: String(1000 + Math.floor(Math.random() * 8999)), createdAt: now - 5 * HOUR, timeline: [],
      payment: { status: "pending", mode: "none" }, ...o,
    } as Booking;
    // Live seeded sessions already have a distinct end OTP (mirrors http start).
    if (booking.status === "in_service" && !booking.endOtp) {
      let code = String(1000 + Math.floor(Math.random() * 8999));
      while (code === booking.otp) code = String(1000 + Math.floor(Math.random() * 8999));
      booking.endOtp = code;
      booking.endOtpExpiresAt = (booking.startedAt ?? now) + booking.duration * 60 * 1000 + 30 * 60 * 1000;
    }
    return booking;
  };

  const bookings: Booking[] = [
    mk({
      id: "JK-1001", service: "home-massage", customerId: "C-101", date: Y, time: "10:00", status: "departed", trainerId: "t4", createdAt: now - 30 * HOUR,
      arrivedAt: now - 26 * HOUR, startedAt: now - 26 * HOUR + 6 * MIN, completedAt: now - 25 * HOUR + 8 * MIN, departedAt: now - 25 * HOUR + 12 * MIN,
      report: { checklist: ["Neck & shoulders", "Back & spine", "Aromatherapy oil used"], notes: "Customer had tight shoulders. Recommended daily stretching." },
      review: { rating: 5, punctuality: 5, quality: 5, behaviour: 5, text: "Wonderful session, Sunita was lovely and on time.", at: now - 24 * HOUR },
      payment: { status: "paid", mode: "upi" },
      timeline: [{ at: now - 30 * HOUR, label: "Booking request received" }, { at: now - 29 * HOUR, label: "Confirmed by owner" }, { at: now - 28 * HOUR, label: "Sunita Mohanty assigned" }, { at: now - 26 * HOUR, label: "Trainer arrived (OTP verified)" }, { at: now - 25 * HOUR + 12 * MIN, label: "Trainer departed" }],
    }),
    mk({
      id: "JK-1002", service: "physiotherapy", customerId: "C-102", date: Y, time: "16:00", status: "departed", trainerId: "t2", mode: "home", createdAt: now - 40 * HOUR,
      arrivedAt: now - 20 * HOUR, startedAt: now - 20 * HOUR + 4 * MIN, completedAt: now - 19 * HOUR + 2 * MIN, departedAt: now - 19 * HOUR + 6 * MIN,
      report: { checklist: ["Assessment done", "Manual therapy", "Exercise programme", "Pain score recorded"], notes: "Knee flexion improved to 95°. Continue exercises twice daily." },
      review: { rating: 4, punctuality: 4, quality: 5, behaviour: 5, text: "Very patient with my father. Slightly late but informed us on WhatsApp.", at: now - 18 * HOUR },
      payment: { status: "paid", mode: "cash" },
      timeline: [{ at: now - 40 * HOUR, label: "Booking request received" }, { at: now - 39 * HOUR, label: "Confirmed by owner" }, { at: now - 38 * HOUR, label: "Priya Das assigned" }, { at: now - 20 * HOUR, label: "Trainer arrived (OTP verified)" }, { at: now - 19 * HOUR + 6 * MIN, label: "Trainer departed" }],
    }),
    mk({
      id: "JK-1003", service: "sports-massage", customerId: "C-108", date: Y, time: "18:00", status: "departed", trainerId: "t3", createdAt: now - 36 * HOUR,
      arrivedAt: now - 17 * HOUR + 25 * MIN, startedAt: now - 17 * HOUR + 28 * MIN, completedAt: now - 16 * HOUR + 20 * MIN, departedAt: now - 16 * HOUR + 24 * MIN,
      report: { checklist: ["Calves & hamstrings", "Quads & hips"], notes: "Trainer arrived 25 min late due to traffic." },
      review: { rating: 2, punctuality: 1, quality: 4, behaviour: 4, text: "Therapist arrived 25 minutes late. Massage itself was good.", at: now - 15 * HOUR },
      payment: { status: "paid", mode: "online" },
      timeline: [{ at: now - 36 * HOUR, label: "Booking request received" }, { at: now - 35 * HOUR, label: "Confirmed by owner" }, { at: now - 34 * HOUR, label: "Rakesh Nayak assigned" }, { at: now - 17 * HOUR + 25 * MIN, label: "Trainer arrived (OTP verified)" }, { at: now - 16 * HOUR + 24 * MIN, label: "Trainer departed" }],
    }),
    mk({
      id: "JK-1004", service: "physiotherapy", customerId: "C-105", date: T, time: "10:00", status: "in_service", trainerId: "t6", mode: "home", createdAt: now - 20 * HOUR,
      arrivedAt: now - 33 * MIN, startedAt: now - 27 * MIN, payment: { status: "pending", mode: "none" }, painAreas: ["Lower back", "Hips"],
      timeline: [{ at: now - 20 * HOUR, label: "Booking request received" }, { at: now - 19 * HOUR, label: "Confirmed by owner" }, { at: now - 18 * HOUR, label: "Manoj Panda assigned" }, { at: now - 33 * MIN, label: "Trainer arrived (OTP verified)" }, { at: now - 27 * MIN, label: "Service started" }],
    }),
    mk({
      id: "JK-1005", service: "sports-training", customerId: "C-103", date: T, time: "16:30".replace("16:30", "17:00"), status: "assigned", trainerId: "t3", createdAt: now - 10 * HOUR,
      timeline: [{ at: now - 10 * HOUR, label: "Booking request received" }, { at: now - 9 * HOUR, label: "Confirmed by owner" }, { at: now - 8 * HOUR, label: "Rakesh Nayak assigned" }],
    }),
    mk({
      id: "JK-1006", service: "home-massage", customerId: "C-107", date: T, time: "16:00", status: "assigned", trainerId: "t1", createdAt: now - 6 * HOUR, painAreas: ["Neck", "Shoulders"], notes: "Please bring aroma oil. 3rd floor, no lift.",
      payment: { status: "pending", mode: "none" },
      timeline: [{ at: now - 6 * HOUR, label: "Booking request received" }, { at: now - 5 * HOUR, label: "Confirmed by owner" }, { at: now - 4 * HOUR, label: "Arun Kumar assigned" }],
    }),
    mk({
      id: "JK-1007", service: "sports-massage", customerId: "C-104", date: T, time: "18:30".replace("18:30", "19:00"), status: "assigned", trainerId: "t1", createdAt: now - 7 * HOUR, painAreas: ["Legs"],
      timeline: [{ at: now - 7 * HOUR, label: "Booking request received" }, { at: now - 6 * HOUR, label: "Confirmed by owner" }, { at: now - 3 * HOUR, label: "Arun Kumar assigned" }],
    }),
    mk({
      id: "JK-1008", service: "rehab-program", customerId: "C-106", date: TM, time: "09:00", status: "new", createdAt: now - 25 * MIN, price: 4999, source: "website", painAreas: ["Knees"], notes: "ACL surgery 6 weeks ago.",
      therapistPref: "any", timeline: [{ at: now - 25 * MIN, label: "Booking request received" }],
    }),
    mk({
      id: "JK-1009", service: "home-massage", customerId: "C-107", date: TM, time: "11:00", status: "new", createdAt: now - 8 * MIN, source: "whatsapp", therapistPref: "female",
      timeline: [{ at: now - 8 * MIN, label: "Enquiry received via WhatsApp" }],
    }),
    mk({
      id: "JK-1010", service: "strength-conditioning", customerId: "C-104", date: TM, time: "07:00", status: "confirmed", createdAt: now - 3 * HOUR,
      timeline: [{ at: now - 3 * HOUR, label: "Booking request received" }, { at: now - 2 * HOUR, label: "Confirmed by owner" }],
    }),
  ];

  const complaints: Complaint[] = [
    { id: "CMP-01", bookingId: "JK-1003", name: "Tapan Behera", phone: "+91 98240 11008", category: "Late arrival", text: "Therapist arrived 25 minutes late without informing us in advance.", status: "review", assignee: "Owner", createdAt: now - 14 * HOUR },
    { id: "CMP-02", name: "Mamata Jena", phone: "+91 98240 11099", category: "Billing", text: "Charged ₹100 extra on the sports training invoice.", status: "resolved", assignee: "Accounts", resolution: "Refund of ₹100 issued via UPI.", createdAt: now - 3 * 24 * HOUR },
  ];

  const names = ["Amit Das", "Biswa Rout", "Chitra Sethi", "Dinesh Pradhan", "Ekta Gupta", "Farhan Ali", "Gita Naik", "Harish Tirkey", "Ipsita Dash", "Jatin Khuntia"];
  const registrations: Registration[] = names.map((n, i) => {
    const ev = EVENTS[i % 4];
    return {
      id: `REG-${2001 + i}`, eventId: ev.id, name: n, phone: `+91 97770 2${String(1000 + i * 13)}`, category: ev.categories[i % ev.categories.length],
      amount: ev.fee, method: i % 3 === 0 ? "UPI" : i % 3 === 1 ? "Card" : "UPI", createdAt: now - (i + 1) * 5 * HOUR, checkedIn: false,
    };
  });

  const orders: Order[] = [
    { id: "ORD-501", name: "Bhaskar Sahoo", phone: "+91 98240 11004", items: [{ id: "p4", qty: 1 }, { id: "p1", qty: 1 }], total: 1498, payment: "UPI", status: "confirmed", createdAt: now - 20 * HOUR },
    { id: "ORD-502", name: "Lipsa Nayak", phone: "+91 98240 11003", items: [{ id: "p6", qty: 1 }], total: 1899, payment: "Cash on delivery", status: "new", createdAt: now - 4 * HOUR },
  ];

  const campaigns: Campaign[] = [
    { id: "CMP-W1", name: "Diwali offer – 10% off", audience: "All customers", message: "🪔 Diwali wishes from JK Home Fitcare! Enjoy 10% off any service with code JK10.", count: 128, delivered: 124, at: now - 14 * 24 * HOUR, channel: "WhatsApp" },
    { id: "CMP-W2", name: "5K Run registrations open", audience: "Sports training customers", message: "Registrations for the Rourkela 5K Wellness Run are open! Register now.", count: 46, delivered: 45, at: now - 5 * 24 * HOUR, channel: "WhatsApp" },
  ];

  const activity: Activity[] = [
    { id: "a1", at: now - 8 * MIN, kind: "booking", text: "New WhatsApp enquiry · Home Massage · Pooja Singh" },
    { id: "a2", at: now - 25 * MIN, kind: "booking", text: "New booking request · Rehabilitation Program · Mahesh Dehury" },
    { id: "a3", at: now - 27 * MIN, kind: "start", text: "Manoj Panda started service · Physiotherapy · Rina Mohapatra" },
    { id: "a4", at: now - 33 * MIN, kind: "arrive", text: "Manoj Panda arrived at Rina Mohapatra's home (OTP verified)" },
    { id: "a5", at: now - 3 * HOUR, kind: "assign", text: "Arun Kumar assigned to JK-1007 · Sports Recovery Massage" },
    { id: "a6", at: now - 14 * HOUR, kind: "complaint", text: "Complaint filed · Late arrival · Tapan Behera" },
    { id: "a7", at: now - 15 * HOUR, kind: "review", text: "2★ review received for Rakesh Nayak · JK-1003" },
  ];

  const gallery: GalleryItem[] = GALLERY.map((src, i) => ({
    id: `G-${String(i + 1).padStart(3, "0")}`,
    src,
    caption: ["Centre sessions", "Home visits", "Community events", "Team at work"][i % 4],
    addedAt: now - (GALLERY.length - i) * 24 * HOUR,
    source: "seed" as const,
  }));

  return { ready: false, activeTrainerId: "t1", customers, bookings, complaints, registrations, orders, campaigns, activity, offTrainers: TRAINERS.filter((t) => t.offDuty).map((t) => t.id), gallery, trainers: [], likes: [] }
}

const SERVER_STATE: State = makeSeed(Date.UTC(2026, 10, 25, 6, 0, 0));
let state: State | null = null;
const listeners = new Set<() => void>();

function load(): State {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as State;
      const s: State = { ...parsed, ready: true };
      if (!Array.isArray(s.gallery) || s.gallery.length === 0) {
        s.gallery = makeSeed(Date.now()).gallery;
      }
      if (!Array.isArray(s.trainers)) {
        s.trainers = [];
      }
      return s;
    }
  } catch {
    /* ignore */
  }
  const s = { ...makeSeed(Date.now()), ready: true };
  try {
    window.localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* ignore */
  }
  return s;
}

function snapshot(): State {
  if (typeof window === "undefined") return SERVER_STATE;
  if (!state) state = load();
  return state;
}

function emit() {
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY && e.newValue) {
      try {
        state = { ...(JSON.parse(e.newValue) as State), ready: true };
        emit();
      } catch {
        /* ignore */
      }
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

function mutate(fn: (s: State) => State) {
  const next = fn(snapshot());
  state = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
  emit();
}

export function useDemo(): State {
  return useSyncExternalStore(subscribe, snapshot, () => SERVER_STATE);
}

export function useNow(interval = 1000) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, interval);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [interval]);
  return now;
}

/* ---------- helpers ---------- */

function pushAct(s: State, text: string, kind: Activity["kind"]): Activity[] {
  return [{ id: uid("a"), at: Date.now(), text, kind }, ...s.activity].slice(0, 60);
}

function patchBooking(s: State, id: string, fn: (b: Booking) => Booking): Booking[] {
  return s.bookings.map((b) => (b.id === id ? fn(b) : b));
}

export function getTrainer(id?: string) {
  if (!id) return undefined;
  const staticT = TRAINERS.find((t) => t.id === id);
  if (staticT) return staticT;
  // onboarded trainers (approved) are exposed through the demo store
  try {
    const raw = typeof window !== "undefined" ? window.localStorage.getItem("jk-demo-v3") : null;
    if (raw) {
      const st = JSON.parse(raw) as { trainers?: TrainerProfile[] };
      const t = st.trainers?.find((x) => x.id === id && x.status === "approved");
      if (t) {
        return {
          id: t.id, name: t.name, gender: t.gender, role: t.role,
          specialties: t.specialties, services: t.services, exp: t.exp,
          rating: 4.8, reviews: 0, languages: t.languages, area: t.areas[0] ?? "Rourkela",
          phone: t.phone, jobsDone: 0, color: "#2f7563", bio: t.bio, photo: t.photo,
        } satisfies Trainer;
      }
    }
  } catch {
    /* ignore */
  }
  return undefined;
}

/** Demo-store helper for the frontend API layer: bookings for a normalized phone. */
export function getBookingsForPhone(phone: string): Booking[] {
  const digits = phone.replace(/\D/g, "").slice(-10);
  if (digits.length !== 10) return [];
  return snapshot().bookings.filter((b) => b.phone.replace(/\D/g, "").slice(-10) === digits);
}

/** Link all guest bookings (by guestId or email) to a newly created Clerk account. */
export function linkGuestBookings(clerkUserId: string, guestId: string | null, email: string | null): { linked: number } {
  const s = snapshot();
  let linked = 0;
  const mutated = s.bookings.map((b) => {
    const matchByGuest = guestId && b.guestId && b.guestId === guestId;
    const matchByEmail = email && b.email && b.email.toLowerCase() === email.toLowerCase();
    if (!b.clerkUserId && (matchByGuest || matchByEmail)) {
      linked += 1;
      return { ...b, clerkUserId, isGuest: false };
    }
    return b;
  });
  if (linked > 0) {
    mutate((st) => ({ ...st, bookings: mutated }));
  }
  return { linked };
}

/** All bookings linked to a Clerk user (includes pre-sign-up guest bookings). */
export function getBookingsForClerkUserId(clerkUserId: string): Booking[] {
  return snapshot().bookings.filter((b) => b.clerkUserId === clerkUserId);
}

/** Onboarded trainers (approved) merged with the static roster. */
export function getAllTrainers(): { static: Trainer[]; onboarded: TrainerProfile[] } {
  const s = snapshot();
  return {
    static: TRAINERS,
    onboarded: s.trainers.filter((t) => t.status === "approved"),
  };
}

/** Demo-store helper for the frontend API layer: full current state (admin bundle). */
export function getSnapshotState(): State {
  return snapshot();
}

export function serviceOf(id: string) {
  return svc(id);
}

/* ---------- actions ---------- */

export interface NewBooking {
  service: string;
  mode: Mode;
  date: string;
  time: string;
  sameDay: boolean;
  therapistPref: "any" | "male" | "female";
  name: string;
  phone: string;
  address: string;
  area: string;
  notes: string;
  painAreas: string[];
  coupon?: string;
  payOnline: boolean;
  acceptedTerms?: boolean;
  termsVersion?: string;
  termsIp?: string;
  termsUserAgent?: string;
  privacyVersion?: string;
  /** Guest identifier for account-less bookings. */
  guestId?: string;
  /** Email captured at booking time for post-sign-up account linking. */
  email?: string;
}

export function createBooking(input: NewBooking): Booking {
  const s = snapshot();
  const service = svc(input.service);
  const maxNum = s.bookings.reduce((m, b) => Math.max(m, parseInt(b.id.replace("JK-", ""), 10) || 0), 1000);
  const id = `JK-${maxNum + 1}`;
  const disc = input.coupon && COUPONS[input.coupon.toUpperCase()] ? Math.round(service.price * COUPONS[input.coupon.toUpperCase()]) : 0;
  const now = Date.now();
  const phoneNorm = input.phone.replace(/\D/g, "").slice(-10);
  let customer = s.customers.find((c) => c.phone.replace(/\D/g, "").slice(-10) === phoneNorm);
  const isNew = !customer;
  if (!customer) {
    customer = { id: `C-${101 + s.customers.length}`, name: input.name, phone: "+91 " + phoneNorm, area: input.area, address: input.address, notes: "", joined: now };
  }
  const booking: Booking = {
    id, service: input.service, customerId: customer.id, name: input.name, phone: "+91 " + phoneNorm, address: input.address, area: input.area,
    mode: input.mode, date: input.date, time: input.time, duration: service.duration, price: service.price, discount: disc,
    coupon: disc ? input.coupon!.toUpperCase() : undefined, therapistPref: input.therapistPref, sameDay: input.sameDay, notes: input.notes,
    painAreas: input.painAreas, source: "website", status: "new", otp: String(1000 + Math.floor(Math.random() * 8999)), createdAt: now,
    timeline: [{ at: now, label: "Booking request received" }],
    termsVersion: input.acceptedTerms ? (input.termsVersion ?? "v1.0-2026-12") : undefined,
    termsAcceptedAt: input.acceptedTerms ? now : undefined,
    privacyConsentAt: input.acceptedTerms ? now : undefined,
    termsIp: input.acceptedTerms ? input.termsIp : undefined,
    termsUserAgent: input.acceptedTerms ? input.termsUserAgent : undefined,
    privacyVersion: input.acceptedTerms ? input.privacyVersion : undefined,
    payment: input.payOnline ? { status: "paid", mode: "online" } : { status: "pending", mode: "none" },
    guestId: input.guestId ?? undefined,
    email: input.email ?? undefined,
    isGuest: true,
  };
  const cust = customer;
  mutate((st) => ({
    ...st,
    customers: isNew ? [...st.customers, cust] : st.customers,
    bookings: [booking, ...st.bookings],
    activity: pushAct(st, `New booking request · ${service.name} · ${input.name}${input.sameDay ? " · SAME-DAY" : ""}`, "booking"),
  }));
  return booking;
}

export function confirmBooking(id: string) {
  mutate((s) => ({
    ...s,
    bookings: patchBooking(s, id, (b) => ({ ...b, status: "confirmed", timeline: [...b.timeline, { at: Date.now(), label: "Confirmed by owner · WhatsApp sent" }] })),
    activity: pushAct(s, `Owner confirmed ${id} · WhatsApp confirmation sent`, "booking"),
  }));
}

export function assignTrainer(id: string, trainerId: string) {
  const t = getTrainer(trainerId)!;
  mutate((s) => ({
    ...s,
    bookings: patchBooking(s, id, (b) => ({ ...b, trainerId, status: "assigned", timeline: [...b.timeline, { at: Date.now(), label: `${t.name} assigned` }] })),
    activity: pushAct(s, `${t.name} assigned to ${id}`, "assign"),
  }));
}

export function cancelBooking(id: string) {
  mutate((s) => ({
    ...s,
    bookings: patchBooking(s, id, (b) => ({ ...b, status: "cancelled", timeline: [...b.timeline, { at: Date.now(), label: "Cancelled" }] })),
    activity: pushAct(s, `Booking ${id} cancelled`, "booking"),
  }));
}

export function removeCustomer(id: string) {
  mutate((s) => {
    const c = s.customers.find((x) => x.id === id);
    const name = c ? c.name : id;
    const bookingCount = s.bookings.filter((b) => b.customerId === id).length;
    return {
      ...s,
      customers: s.customers.filter((x) => x.id !== id),
      bookings: s.bookings.filter((b) => b.customerId !== id),
      activity: pushAct(s, `Removed customer ${name} and ${bookingCount} booking(s)`, "booking"),
    };
  });
}

export function updateCustomer(id: string, patch: Partial<Pick<Customer, "notes" | "address" | "area" | "name">>) {
  mutate((s) => ({
    ...s,
    customers: s.customers.map((c) => (c.id === id ? { ...c, ...patch } : c)),
  }));
}

export function markPaid(id: string, mode: "cash" | "upi" | "online") {
  mutate((s) => ({
    ...s,
    bookings: patchBooking(s, id, (b) => ({ ...b, payment: { status: "paid", mode } })),
    activity: pushAct(s, `Payment received for ${id} (${mode.toUpperCase()})`, "payment"),
  }));
}

export function markArrived(id: string, otp: string): boolean {
  const b = snapshot().bookings.find((x) => x.id === id);
  if (!b || b.status !== "assigned" || b.otp !== otp) return false;
  const t = getTrainer(b.trainerId);
  mutate((s) => ({
    ...s,
    bookings: patchBooking(s, id, (x) => ({ ...x, status: "arrived", arrivedAt: Date.now(), timeline: [...x.timeline, { at: Date.now(), label: "Trainer arrived (OTP verified)" }] })),
    activity: pushAct(s, `${t?.name} arrived at ${b.name}'s location (OTP verified)`, "arrive"),
  }));
  return true;
}

/** Demo mirror of the http end-OTP mint: distinct from the arrival OTP. */
function mintEndOtp(arrivalOtp: string, durationMin: number, startedAt: number): { endOtp: string; endOtpExpiresAt: number } {
  let code = String(1000 + Math.floor(Math.random() * 8999));
  while (code === arrivalOtp) code = String(1000 + Math.floor(Math.random() * 8999));
  return { endOtp: code, endOtpExpiresAt: startedAt + (durationMin || 60) * 60 * 1000 + 30 * 60 * 1000 };
}

export function startService(id: string) {
  const b = snapshot().bookings.find((x) => x.id === id);
  if (!b) return;
  if (b.status === "in_service") return; // idempotent: never reset timer / re-mint end OTP
  if (b.status !== "arrived") return;
  const t = getTrainer(b.trainerId);
  const startedAt = Date.now();
  const endOtp = mintEndOtp(b.otp, b.duration, startedAt);
  mutate((s) => ({
    ...s,
    bookings: patchBooking(s, id, (x) => ({ ...x, status: "in_service", startedAt, ...endOtp, timeline: [...x.timeline, { at: startedAt, label: "Service started · timer running" }] })),
    activity: pushAct(s, `${t?.name} started service · ${svc(b.service).name} · ${b.name}`, "start"),
  }));
}

export function completeService(id: string, report: { checklist: string[]; notes: string }, otp: string, collected?: "cash" | "upi"): boolean {
  const b = snapshot().bookings.find((x) => x.id === id);
  if (!b || b.status !== "in_service") return false;
  const hasEndOtp = Boolean(b.endOtp);
  const legacyFallback = !hasEndOtp;
  if (hasEndOtp) {
    if (b.endOtpExpiresAt && Date.now() > b.endOtpExpiresAt) return false;
    if (b.endOtp !== otp) return false;
  } else if (b.otp !== otp) return false;
  const serviceChecklist: string[] = svc(b.service).checklist ?? [];
  const submitted = [...new Set(report.checklist)];
  if (!submitted.length || (serviceChecklist.length > 0 && submitted.some((c) => !serviceChecklist.includes(c)))) return false;
  const t = getTrainer(b.trainerId);
  const now = Date.now();
  const elapsedMin = b.startedAt ? (now - b.startedAt) / 60000 : 0;
  const shortSession = elapsedMin < 0.8 * (b.duration || 60);
  const partialChecklist = serviceChecklist.length > 0 && submitted.length < serviceChecklist.length;
  const payoutHold = Boolean(b.payoutHold || b.disputeFlag || legacyFallback || shortSession || partialChecklist);
  mutate((s) => ({
    ...s,
    bookings: patchBooking(s, id, (x) => ({
      ...x, status: "completed", completedAt: now, endedBy: "trainer", payoutHold,
      endOtp: undefined, endOtpExpiresAt: undefined,
      report: { ...report, checklist: submitted },
      payment: collected && x.payment.status !== "paid" ? { status: "paid", mode: collected } : x.payment,
      timeline: [...x.timeline, { at: now, label: `Service completed · report submitted (end OTP verified)${shortSession ? ` · early end ${Math.round(elapsedMin)}/${b.duration} min · payout held` : ""}${legacyFallback ? " · legacy OTP · payout held" : ""}` }],
    })),
    activity: pushAct(s, `${t?.name} completed service for ${b.name} · report submitted`, "complete"),
  }));
  return true;
}

export function markDeparted(id: string) {
  const b = snapshot().bookings.find((x) => x.id === id);
  if (!b || b.status !== "completed") return;
  const t = getTrainer(b.trainerId);
  mutate((s) => ({
    ...s,
    bookings: patchBooking(s, id, (x) => ({ ...x, status: "departed", departedAt: Date.now(), timeline: [...x.timeline, { at: Date.now(), label: "Trainer departed · feedback link sent" }] })),
    activity: pushAct(s, `${t?.name} departed · feedback link sent to ${b.name}`, "complete"),
  }));
}

/** Demo mirror: customer concern during a live session — hold payout, never auto-end. */
export function reportSessionDispute(id: string, reason: string) {
  const s = snapshot();
  const b = s.bookings.find((x) => x.id === id);
  if (!b || !["arrived", "in_service", "completed", "departed"].includes(b.status)) return;
  mutate((st) => ({
    ...st,
    bookings: patchBooking(st, id, (x) => ({ ...x, disputeFlag: true, payoutHold: true, timeline: [...x.timeline, { at: Date.now(), label: `Customer raised a concern · payout held · ${reason}` }] })),
    activity: pushAct(st, `${b.name} · session concern raised · payout held`, "complaint"),
  }));
}

/** Demo mirror: owner force-end — always payout-held for review. */
export function forceEndSession(id: string, reason: string) {
  const s = snapshot();
  const b = s.bookings.find((x) => x.id === id);
  if (!b || !["arrived", "in_service", "completed"].includes(b.status)) return;
  const now = Date.now();
  mutate((st) => ({
    ...st,
    bookings: patchBooking(st, id, (x) => ({
      ...x,
      status: "departed",
      completedAt: x.completedAt ?? now,
      departedAt: x.departedAt ?? now,
      endedBy: "owner",
      payoutHold: true,
      endOtp: undefined,
      endOtpExpiresAt: undefined,
      timeline: [...x.timeline, { at: now, label: `Session force-ended by owner · payout held for review · ${reason}` }],
    })),
    activity: pushAct(st, `${b.name} · session force-ended by owner · payout held`, "complaint"),
  }));
}

/** Demo mirror: owner payout-hold toggle. */
export function setSessionPayoutHold(id: string, hold: boolean, reason?: string) {
  const s = snapshot();
  const b = s.bookings.find((x) => x.id === id);
  if (!b) return;
  mutate((st) => ({
    ...st,
    bookings: patchBooking(st, id, (x) => ({ ...x, payoutHold: hold, timeline: [...x.timeline, { at: Date.now(), label: hold ? `Payout held by owner${reason ? ` · ${reason}` : ""}` : `Payout hold released by owner${reason ? ` · ${reason}` : ""}` }] })),
    activity: hold ? pushAct(st, `${b.name} · payout held by owner`, "complaint") : st.activity,
  }));
}

export function submitReview(id: string, review: Omit<Review, "at">) {
  mutate((s) => ({
    ...s,
    bookings: patchBooking(s, id, (b) => ({ ...b, review: { ...review, at: Date.now() }, timeline: [...b.timeline, { at: Date.now(), label: `Customer review · ${review.rating}★` }] })),
    activity: pushAct(s, `${review.rating}★ review received for ${id}`, "review"),
  }));
}

export function confirmCustomerReceipt(id: string) {
  const s = snapshot();
  const b = s.bookings.find((x) => x.id === id);
  if (!b || !["completed", "departed"].includes(b.status)) return;
  mutate((st) => ({
    ...st,
    bookings: patchBooking(st, id, (x) => ({ ...x, customerConfirmedAt: Date.now(), timeline: [...x.timeline, { at: Date.now(), label: "Customer confirmed receipt of session" }] })),
    activity: pushAct(st, `${b.name} confirmed session receipt`, "review"),
  }));
}

export function cancelEmergency(id: string, reason: string, cancelledBy: "trainer" | "customer") {
  const s = snapshot();
  const b = s.bookings.find((x) => x.id === id);
  if (!b || !["arrived", "in_service"].includes(b.status)) return;
  mutate((st) => ({
    ...st,
    bookings: patchBooking(st, id, (x) => ({ ...x, status: "cancelled", cancelReason: reason, cancelledBy, timeline: [...x.timeline, { at: Date.now(), label: `Emergency cancel · ${cancelledBy} · ${reason}` }] })),
    activity: pushAct(st, `${b.name} · emergency cancel (${cancelledBy})`, "complaint"),
  }));
}

export function scheduleFollowUp(id: string, followUpAt: string) {
  const s = snapshot();
  const b = s.bookings.find((x) => x.id === id);
  if (!b || !["completed", "departed"].includes(b.status)) return;
  mutate((st) => ({
    ...st,
    bookings: patchBooking(st, id, (x) => ({ ...x, followUpAt: new Date(followUpAt).getTime(), timeline: [...x.timeline, { at: Date.now(), label: `Follow-up scheduled · ${followUpAt}` }] })),
    activity: pushAct(st, `${b.name} · follow-up scheduled · ${followUpAt}`, "message"),
  }));
}

export function markFollowUpDone(id: string) {
  mutate((s) => {
    const b = s.bookings.find((x) => x.id === id);
    if (!b) return s;
    return {
      ...s,
      bookings: patchBooking(s, id, (x) => ({ ...x, followUpDone: true, timeline: [...x.timeline, { at: Date.now(), label: "Follow-up completed" }] })),
      activity: pushAct(s, `${b.name} · follow-up completed`, "message"),
    };
  });
}

export function markNoShow(id: string, reason: string) {
  const s = snapshot();
  const b = s.bookings.find((x) => x.id === id);
  if (!b) return;
  mutate((st) => {
    const patch: any = { ...b, noShow: true, status: "cancelled", cancelReason: reason, cancelledBy: "owner", timeline: [...b.timeline, { at: Date.now(), label: `No-show · ${reason}` }] };
    if (b.payment.status === "paid") patch.refundFlag = true;
    return {
      ...st,
      bookings: patchBooking(st, id, () => patch),
      activity: pushAct(st, `${b.name} · no-show${b.payment.status === "paid" ? " · refund flagged" : ""}`, "complaint"),
    };
  });
}

export function markRefundFlag(id: string, flag: boolean) {
  const s = snapshot();
  const b = s.bookings.find((x) => x.id === id);
  if (!b) return;
  mutate((st) => ({
    ...st,
    bookings: patchBooking(st, id, (x) => ({ ...x, refundFlag: flag, timeline: [...x.timeline, { at: Date.now(), label: flag ? "Refund flagged · owner review needed" : "Refund flag cleared" }] })),
    activity: pushAct(st, `${b.name} · refund ${flag ? "flagged" : "cleared"}`, "complaint"),
  }));
}

/** In-app session extension (demo): pro-rata price increase + duration bump. */
export function extendBookingSession(id: string, extraMinutes: number): { ok: boolean; durationMin?: number; price?: number; extensionRupees?: number } {
  const s = snapshot();
  const b = s.bookings.find((x) => x.id === id);
  if (!b || !["arrived", "in_service"].includes(b.status) || ![15, 30].includes(extraMinutes)) return { ok: false };
  const extensionRupees = Math.round((b.price / (b.duration || 60)) * extraMinutes);
  const newPrice = b.price + extensionRupees;
  const newDuration = (b.duration || 60) + extraMinutes;
  mutate((st) => ({
    ...st,
    bookings: patchBooking(st, id, (x) => ({
      ...x,
      price: newPrice,
      duration: newDuration,
      endOtpExpiresAt: x.endOtpExpiresAt ? x.endOtpExpiresAt + extraMinutes * 60 * 1000 : x.endOtpExpiresAt,
      timeline: [...x.timeline, { at: Date.now(), label: `Session extended · +${extraMinutes} min · ₹${extensionRupees} (in-app, pro-rata)` }],
    })),
    activity: pushAct(st, `${b.name} · session extended +${extraMinutes} min · ₹${extensionRupees}`, "payment"),
  }));
  return { ok: true, durationMin: newDuration, price: newPrice, extensionRupees };
}

/** Demo: record trainer agreement acceptance on the profile/applications row. */
export function acceptTrainerAgreement(trainerId: string, meta: { agreementVersion: string; agreementAcceptedAt: number }) {
  mutate((s) => {
    const exists = s.trainers.some((t) => t.id === trainerId);
    if (exists) {
      return {
        ...s,
        trainers: s.trainers.map((t) => (t.id === trainerId ? { ...t, agreementVersion: meta.agreementVersion, agreementAcceptedAt: meta.agreementAcceptedAt } : t)),
        activity: pushAct(s, `Trainer agreement accepted · ${trainerId} · ${meta.agreementVersion}`, "gallery"),
      };
    }
    // Seeded static trainers (t1–t10) have no store profile yet — create one
    // from the static roster so the gate clears in demo mode.
    const base = TRAINERS.find((t) => t.id === trainerId);
    if (!base) return s;
    const profile: TrainerProfile = {
      id: base.id,
      name: base.name,
      email: "",
      phone: base.phone,
      password: "",
      role: base.role,
      specialties: base.specialties ?? [],
      services: base.services ?? [],
      exp: base.exp ?? 0,
      languages: base.languages ?? [],
      areas: base.area ? [base.area] : [],
      bio: base.bio ?? "",
      gender: base.gender ?? "m",
      photo: base.photo,
      status: "approved",
      joinedAt: Date.now(),
      agreementVersion: meta.agreementVersion,
      agreementAcceptedAt: meta.agreementAcceptedAt,
    };
    return {
      ...s,
      trainers: [profile, ...s.trainers],
      activity: pushAct(s, `Trainer agreement accepted · ${trainerId} · ${meta.agreementVersion}`, "gallery"),
    };
  });
}

export function fileComplaint(c: { bookingId?: string; name: string; phone: string; category: string; text: string }): Complaint {
  const s = snapshot();
  const comp: Complaint = { ...c, id: `CMP-${String(s.complaints.length + 1).padStart(2, "0")}`, status: "new", createdAt: Date.now() };
  mutate((st) => ({ ...st, complaints: [comp, ...st.complaints], activity: pushAct(st, `Complaint filed · ${c.category} · ${c.name}`, "complaint") }));
  return comp;
}

export function updateComplaint(id: string, patch: Partial<Complaint>) {
  mutate((s) => ({
    ...s,
    complaints: s.complaints.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    activity: patch.status ? pushAct(s, `Complaint ${id} → ${patch.status}`, "complaint") : s.activity,
  }));
}

export function registerEvent(r: { eventId: string; name: string; phone: string; category: string; amount: number; method: string }): Registration {
  const s = snapshot();
  const maxNum = s.registrations.reduce((m, x) => Math.max(m, parseInt(x.id.replace("REG-", ""), 10) || 0), 2000);
  const reg: Registration = { ...r, id: `REG-${maxNum + 1}`, createdAt: Date.now(), checkedIn: false };
  const ev = EVENTS.find((e) => e.id === r.eventId)!;
  mutate((st) => ({ ...st, registrations: [reg, ...st.registrations], activity: pushAct(st, `${r.name} registered & paid ₹${r.amount} · ${ev.name}`, "event") }));
  return reg;
}

export function checkInRegistration(id: string) {
  mutate((s) => ({ ...s, registrations: s.registrations.map((r) => (r.id === id ? { ...r, checkedIn: !r.checkedIn } : r)) }));
}

export function placeOrder(o: { name: string; phone: string; items: { id: string; qty: number }[]; payment: string }): Order {
  const s = snapshot();
  const total = o.items.reduce((sum, i) => sum + (PRODUCTS.find((p) => p.id === i.id)?.price ?? 0) * i.qty, 0);
  const maxNum = s.orders.reduce((m, x) => Math.max(m, parseInt(x.id.replace("ORD-", ""), 10) || 0), 500);
  const order: Order = { ...o, total, id: `ORD-${maxNum + 1}`, status: "new", createdAt: Date.now() };
  mutate((st) => ({ ...st, orders: [order, ...st.orders], activity: pushAct(st, `New store order ${order.id} · ${o.name} · ₹${total}`, "order") }));
  return order;
}

export function setOrderStatus(id: string, status: Order["status"]) {
  mutate((s) => ({ ...s, orders: s.orders.map((o) => (o.id === id ? { ...o, status } : o)) }));
}

export function sendCampaign(c: { name: string; audience: string; message: string; count: number; channel: string }) {
  mutate((s) => ({
    ...s,
    campaigns: [{ ...c, id: uid("CMP-"), delivered: Math.max(0, c.count - Math.floor(c.count * 0.03)), at: Date.now() }, ...s.campaigns],
    activity: pushAct(s, `${c.channel} campaign "${c.name}" sent to ${c.count} customers`, "message"),
  }));
}

export function toggleTrainerOff(id: string) {
  mutate((s) => ({ ...s, offTrainers: s.offTrainers.includes(id) ? s.offTrainers.filter((x) => x !== id) : [...s.offTrainers, id] }));
}

export function setActiveTrainer(id: string) {
  mutate((s) => ({ ...s, activeTrainerId: id }));
}

export function addGalleryItem(item: { src: string; caption?: string }): GalleryItem {
  const s = snapshot();
  const g: GalleryItem = {
    id: uid("G-"),
    src: item.src,
    caption: item.caption?.trim() || undefined,
    addedAt: Date.now(),
    source: "upload",
  };
  mutate((st) => ({
    ...st,
    gallery: [g, ...st.gallery],
    activity: pushAct(st, `New gallery photo published${g.caption ? ` · ${g.caption}` : ""}`, "gallery"),
  }));
  return g;
}

export function removeGalleryItem(id: string) {
  mutate((s) => ({
    ...s,
    gallery: s.gallery.filter((g) => g.id !== id),
    activity: pushAct(s, `Gallery photo removed · ${id}`, "gallery"),
  }));
}

export function applyAsTrainer(input: Omit<TrainerProfile, "id" | "status" | "joinedAt">): TrainerProfile {
  const s = snapshot();
  const maxNum = s.trainers.reduce((m, t) => Math.max(m, parseInt(t.id.replace("t", ""), 10) || 0), 10);
  const profile: TrainerProfile = {
    ...input,
    id: `t${maxNum + 1}`,
    status: "applied",
    joinedAt: Date.now(),
  };
  mutate((st) => ({
    ...st,
    trainers: [profile, ...st.trainers],
    activity: pushAct(st, `New trainer application · ${input.name} · ${input.role}`, "gallery"),
  }));
  return profile;
}

export function decideTrainer(id: string, status: "approved" | "rejected", notice?: string) {
  mutate((s) => ({
    ...s,
    trainers: s.trainers.map((t) => (t.id === id ? { ...t, status, notice: status === "rejected" ? (notice ?? t.notice) : undefined } : t)),
    activity: pushAct(s, `Trainer application ${id} ${status}${notice ? ` · ${notice}` : ""}`, "gallery"),
  }));
}

export function updateTrainerProfile(id: string, patch: Partial<Omit<TrainerProfile, "id" | "email" | "password" | "status" | "joinedAt">>) {
  mutate((s) => ({
    ...s,
    trainers: s.trainers.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    activity: pushAct(s, `Trainer profile updated · ${id}`, "gallery"),
  }));
}

export function resetDemo() {
  state = { ...makeSeed(Date.now()), ready: true };
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
  emit();
}

/* ---------- derived ---------- */

export const LIVE_STATUSES: BStatus[] = ["arrived", "in_service", "completed"];

export function bookingTotal(b: Booking) {
  return b.price - b.discount;
}

export function actualMinutes(b: Booking): number | null {
  const end = b.completedAt ?? b.departedAt;
  if (!b.arrivedAt) return null;
  const start = b.arrivedAt;
  const stop = b.departedAt ?? end;
  if (!stop) return null;
  return Math.round((stop - start) / MIN);
}

export function trainerStatus(s: State, trainerId: string): "available" | "on_job" | "off" {
  if (s.offTrainers.includes(trainerId)) return "off";
  const busy = s.bookings.some((b) => b.trainerId === trainerId && (b.status === "arrived" || b.status === "in_service" || b.status === "completed"));
  return busy ? "on_job" : "available";
}

/* ---------- likes (demo) ---------- */

export function getVisitorId(): string {
  if (typeof window === "undefined") return "anon";
  let id = window.localStorage.getItem("jk-visitor-id");
  if (!id) {
    id = `v-${Math.random().toString(36).slice(2, 12)}`;
    try { window.localStorage.setItem("jk-visitor-id", id); } catch { /* ignore */ }
  }
  return id;
}

export function toggleLike(input: { visitorId: string; targetType: "service" | "trainer"; targetId: string }): { liked: boolean; count: number } {
  const s = snapshot();
  const existing = s.likes.find((l) => l.visitorId === input.visitorId && l.targetType === input.targetType && l.targetId === input.targetId);
  let next: typeof s.likes;
  if (existing) {
    next = s.likes.filter((l) => !(l.visitorId === input.visitorId && l.targetType === input.targetType && l.targetId === input.targetId));
  } else {
    next = [...s.likes, { id: uid("L-"), visitorId: input.visitorId, targetType: input.targetType, targetId: input.targetId, createdAt: Date.now() }];
  }
  mutate((st) => ({ ...st, likes: next, activity: pushAct(st, `Like ${existing ? "removed" : "added"} · ${input.targetType} ${input.targetId}`, "message") }));
  const count = next.filter((l) => l.targetType === input.targetType && l.targetId === input.targetId).length;
  return { liked: !existing, count };
}

export function getLikesByVisitor(visitorId: string) {
  return snapshot().likes.filter((l) => l.visitorId === visitorId);
}

export function isLiked(input: { visitorId: string; targetType: "service" | "trainer"; targetId: string }): boolean {
  const s = snapshot();
  return s.likes.some((l) => l.visitorId === input.visitorId && l.targetType === input.targetType && l.targetId === input.targetId);
}

export function likeCount(input: { targetType: "service" | "trainer"; targetId: string }): number {
  const s = snapshot();
  return s.likes.filter((l) => l.targetType === input.targetType && l.targetId === input.targetId).length;
}

export function searchCustomers(q: string) {
  const s = snapshot();
  const term = q.toLowerCase().trim();
  if (!term) return [];
  return s.customers.filter((c) => `${c.name} ${c.phone} ${c.area ?? ""}`.toLowerCase().includes(term)).slice(0, 20);
}

export function searchTrainers(q: string) {
  const term = q.toLowerCase().trim();
  if (!term) return [];
  return TRAINERS.filter((t) => `${t.name} ${t.role} ${t.area} ${t.specialties.join(" ")}`.toLowerCase().includes(term)).slice(0, 20);
}
