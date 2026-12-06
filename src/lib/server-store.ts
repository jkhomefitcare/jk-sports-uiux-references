/**
 * Server-side demo store — in-memory singleton implementing the same State
 * shape as the browser prototype store (src/lib/store.ts).
 *
 * The API routes (src/app/api/**) operate on this store so the frontend's
 * NEXT_PUBLIC_DATA_MODE=http path works end-to-end without external services
 * (Supabase / Razorpay / WhatsApp). Swap the internals for Postgres queries
 * later — the route layer and frontend contracts do not change.
 */

import {
  COUPONS, EVENTS, PRODUCTS, SERVICES, TRAINERS, AREAS,
} from "./data";
import type { BStatus, Mode } from "./data";

export interface ServerCustomer {
  id: string;
  name: string;
  phone: string;
  area: string;
  address: string;
  notes: string;
  joined: number;
}

export interface ServerBooking {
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
  otp: string;
  createdAt: number;
  timeline: { at: number; label: string }[];
  arrivedAt?: number;
  startedAt?: number;
  completedAt?: number;
  departedAt?: number;
  report?: { checklist: string[]; notes: string };
  review?: { rating: number; punctuality: number; quality: number; behaviour: number; text: string; at: number };
  payment: { status: "pending" | "paid"; mode: "cash" | "upi" | "online" | "none" };
}

export interface ServerComplaint {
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

export interface ServerRegistration {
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

export interface ServerOrder {
  id: string;
  name: string;
  phone: string;
  items: { id: string; qty: number }[];
  total: number;
  payment: string;
  status: "new" | "confirmed" | "delivered";
  createdAt: number;
}

export interface ServerCampaign {
  id: string;
  name: string;
  audience: string;
  message: string;
  count: number;
  delivered: number;
  at: number;
  channel: string;
}

export interface ServerState {
  ready: boolean;
  activeTrainerId: string;
  customers: ServerCustomer[];
  bookings: ServerBooking[];
  complaints: ServerComplaint[];
  registrations: ServerRegistration[];
  orders: ServerOrder[];
  campaigns: ServerCampaign[];
  activity: { id: string; at: number; text: string; kind: string }[];
  offTrainers: string[];
}

/* ---------------------------------- seed ---------------------------------- */

function uid(p: string) {
  return p + Math.random().toString(36).slice(2, 8).toUpperCase();
}

function makeSeed(): ServerState {
  const now = Date.now();
  const HOUR = 3600000;
  const MIN = 60000;
  const today = new Date(now);
  const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const T = ymd(today);
  const Y = ymd(new Date(today.getTime() - 86400000));
  const TM = ymd(new Date(today.getTime() + 86400000));

  const customers: ServerCustomer[] = [
    { id: "C-101", name: "Sneha Patra", phone: "+91 98240 11001", area: "Sector 5", address: "Flat 4B, Sunrise Apartments, Sector 5", notes: "Prefers female therapist", joined: now - 90 * 24 * HOUR },
    { id: "C-102", name: "Ashok Rath", phone: "+91 98240 11002", area: "Civil Township", address: "House 17, Civil Township", notes: "Father post knee-surgery", joined: now - 70 * 24 * HOUR },
    { id: "C-103", name: "Lipsa Nayak", phone: "+91 98240 11003", area: "Udit Nagar", address: "22/A Udit Nagar", notes: "Son trains cricket", joined: now - 40 * 24 * HOUR },
    { id: "C-104", name: "Bhaskar Sahoo", phone: "+91 98240 11004", area: "Chhend Colony", address: "Lane 3, Chhend Colony", notes: "", joined: now - 30 * 24 * HOUR },
    { id: "C-105", name: "Rina Mohapatra", phone: "+91 98240 11005", area: "Sector 7", address: "B-12, Sector 7", notes: "Back pain, desk job", joined: now - 12 * 24 * HOUR },
    { id: "C-106", name: "Mahesh Dehury", phone: "+91 98240 11006", area: "Koel Nagar", address: "Koel Nagar Main Road", notes: "Enquired about rehab programme", joined: now - HOUR },
    { id: "C-107", name: "Pooja Singh", phone: "+91 98240 11007", area: "Panposh", address: "Panposh Colony, H-3", notes: "", joined: now - 3 * HOUR },
    { id: "C-108", name: "Tapan Behera", phone: "+91 98240 11008", area: "Basanti Colony", address: "Basanti Colony, Lane 5", notes: "Football player, knee strain", joined: now - 20 * 24 * HOUR },
  ];

  const mk = (o: Partial<ServerBooking> & { id: string; service: string; customerId: string; date: string; time: string; status: BStatus }): ServerBooking => {
    const c = customers.find((x) => x.id === o.customerId)!;
    const s = SERVICES.find((x) => x.id === o.service)!;
    return {
      name: c.name, phone: c.phone, address: c.address, area: c.area, mode: s.modes[0], duration: s.duration,
      price: s.price, discount: 0, therapistPref: "any", sameDay: false, notes: "", painAreas: [], source: "website",
      otp: String(1000 + Math.floor(Math.random() * 8999)), createdAt: now - 5 * HOUR, timeline: [],
      payment: { status: "pending", mode: "none" }, ...o,
    };
  };

  const bookings: ServerBooking[] = [
    mk({ id: "JK-1001", service: "home-massage", customerId: "C-101", date: Y, time: "10:00", status: "departed", trainerId: "t4", createdAt: now - 30 * HOUR, arrivedAt: now - 26 * HOUR, startedAt: now - 26 * HOUR + 6 * MIN, completedAt: now - 25 * HOUR + 8 * MIN, departedAt: now - 25 * HOUR + 12 * MIN, report: { checklist: ["Neck & shoulders", "Back & spine", "Aromatherapy oil used"], notes: "Customer had tight shoulders. Recommended daily stretching." }, review: { rating: 5, punctuality: 5, quality: 5, behaviour: 5, text: "Wonderful session, Sunita was lovely and on time.", at: now - 24 * HOUR }, payment: { status: "paid", mode: "upi" }, timeline: [
      { at: now - 30 * HOUR, label: "Booking request received" }, { at: now - 29 * HOUR, label: "Confirmed by owner" }, { at: now - 28 * HOUR, label: "Sunita Mohanty assigned" }, { at: now - 26 * HOUR, label: "Trainer arrived (OTP verified)" }, { at: now - 25 * HOUR + 12 * MIN, label: "Trainer departed" }] }),
    mk({ id: "JK-1002", service: "physiotherapy", customerId: "C-102", date: Y, time: "16:00", status: "departed", trainerId: "t2", mode: "home", createdAt: now - 40 * HOUR, arrivedAt: now - 20 * HOUR, startedAt: now - 20 * HOUR + 4 * MIN, completedAt: now - 19 * HOUR + 2 * MIN, departedAt: now - 19 * HOUR + 6 * MIN, report: { checklist: ["Assessment done", "Manual therapy", "Exercise programme", "Pain score recorded"], notes: "Knee flexion improved to 95°. Continue exercises twice daily." }, review: { rating: 4, punctuality: 4, quality: 5, behaviour: 5, text: "Very patient with my father. Slightly late but informed us on WhatsApp.", at: now - 18 * HOUR }, payment: { status: "paid", mode: "cash" }, timeline: [
      { at: now - 40 * HOUR, label: "Booking request received" }, { at: now - 39 * HOUR, label: "Confirmed by owner" }, { at: now - 38 * HOUR, label: "Priya Das assigned" }, { at: now - 20 * HOUR, label: "Trainer arrived (OTP verified)" }, { at: now - 19 * HOUR + 6 * MIN, label: "Trainer departed" }] }),
    mk({ id: "JK-1003", service: "sports-massage", customerId: "C-108", date: Y, time: "18:00", status: "departed", trainerId: "t3", createdAt: now - 36 * HOUR, arrivedAt: now - 17 * HOUR + 25 * MIN, startedAt: now - 17 * HOUR + 28 * MIN, completedAt: now - 16 * HOUR + 20 * MIN, departedAt: now - 16 * HOUR + 24 * MIN, report: { checklist: ["Calves & hamstrings", "Quads & hips"], notes: "Trainer arrived 25 min late due to traffic." }, review: { rating: 2, punctuality: 1, quality: 4, behaviour: 4, text: "Therapist arrived 25 minutes late. Massage itself was good.", at: now - 15 * HOUR }, payment: { status: "paid", mode: "online" }, timeline: [
      { at: now - 36 * HOUR, label: "Booking request received" }, { at: now - 35 * HOUR, label: "Confirmed by owner" }, { at: now - 34 * HOUR, label: "Rakesh Nayak assigned" }, { at: now - 17 * HOUR + 25 * MIN, label: "Trainer arrived (OTP verified)" }, { at: now - 16 * HOUR + 24 * MIN, label: "Trainer departed" }] }),
    mk({ id: "JK-1004", service: "physiotherapy", customerId: "C-105", date: T, time: "10:00", status: "in_service", trainerId: "t6", mode: "home", createdAt: now - 20 * HOUR, arrivedAt: now - 33 * MIN, startedAt: now - 27 * MIN, painAreas: ["Lower back", "Hips"], payment: { status: "pending", mode: "none" }, timeline: [
      { at: now - 20 * HOUR, label: "Booking request received" }, { at: now - 19 * HOUR, label: "Confirmed by owner" }, { at: now - 18 * HOUR, label: "Manoj Panda assigned" }, { at: now - 33 * MIN, label: "Trainer arrived (OTP verified)" }, { at: now - 27 * MIN, label: "Service started" }] }),
    mk({ id: "JK-1005", service: "sports-training", customerId: "C-103", date: T, time: "17:00", status: "assigned", trainerId: "t3", createdAt: now - 10 * HOUR, timeline: [
      { at: now - 10 * HOUR, label: "Booking request received" }, { at: now - 9 * HOUR, label: "Confirmed by owner" }, { at: now - 8 * HOUR, label: "Rakesh Nayak assigned" }] }),
    mk({ id: "JK-1006", service: "home-massage", customerId: "C-107", date: T, time: "16:00", status: "assigned", trainerId: "t1", createdAt: now - 6 * HOUR, painAreas: ["Neck", "Shoulders"], notes: "Please bring aroma oil. 3rd floor, no lift.", payment: { status: "pending", mode: "none" }, timeline: [
      { at: now - 6 * HOUR, label: "Booking request received" }, { at: now - 5 * HOUR, label: "Confirmed by owner" }, { at: now - 4 * HOUR, label: "Arun Kumar assigned" }] }),
    mk({ id: "JK-1007", service: "sports-massage", customerId: "C-104", date: T, time: "19:00", status: "assigned", trainerId: "t1", createdAt: now - 7 * HOUR, painAreas: ["Legs"], timeline: [
      { at: now - 7 * HOUR, label: "Booking request received" }, { at: now - 6 * HOUR, label: "Confirmed by owner" }, { at: now - 3 * HOUR, label: "Arun Kumar assigned" }] }),
    mk({ id: "JK-1008", service: "rehab-program", customerId: "C-106", date: TM, time: "09:00", status: "new", createdAt: now - 25 * MIN, price: 4999, source: "website", painAreas: ["Knees"], notes: "ACL surgery 6 weeks ago.", timeline: [{ at: now - 25 * MIN, label: "Booking request received" }] }),
    mk({ id: "JK-1009", service: "home-massage", customerId: "C-107", date: TM, time: "11:00", status: "new", createdAt: now - 8 * MIN, source: "whatsapp", therapistPref: "female", timeline: [{ at: now - 8 * MIN, label: "Enquiry received via WhatsApp" }] }),
    mk({ id: "JK-1010", service: "strength-conditioning", customerId: "C-104", date: TM, time: "07:00", status: "confirmed", createdAt: now - 3 * HOUR, timeline: [
      { at: now - 3 * HOUR, label: "Booking request received" }, { at: now - 2 * HOUR, label: "Confirmed by owner" }] }),
  ];

  return {
    ready: true,
    activeTrainerId: "t1",
    customers,
    bookings,
    complaints: [
      { id: "CMP-01", bookingId: "JK-1003", name: "Tapan Behera", phone: "+91 98240 11008", category: "Late arrival", text: "Therapist arrived 25 minutes late without informing us in advance.", status: "review", assignee: "Owner", createdAt: now - 14 * HOUR },
      { id: "CMP-02", name: "Mamata Jena", phone: "+91 98240 11099", category: "Billing", text: "Charged ₹100 extra on the sports training invoice.", status: "resolved", assignee: "Accounts", resolution: "Refund of ₹100 issued via UPI.", createdAt: now - 3 * 24 * HOUR },
    ],
    registrations: [...Array(6)].map((_, i) => ({
      id: `REG-${2001 + i}`, eventId: EVENTS[i % EVENTS.length].id, name: ["Amit Das", "Biswa Rout", "Chitra Sethi", "Dinesh Pradhan", "Ekta Gupta", "Farhan Ali"][i], phone: `+91 97770 2${String(1000 + i * 13)}`, category: EVENTS[i % EVENTS.length].categories[i % EVENTS[i % EVENTS.length].categories.length], amount: EVENTS[i % EVENTS.length].fee, method: i % 2 === 0 ? "UPI" : "Card", createdAt: now - (i + 1) * 5 * HOUR, checkedIn: false,
    })),
    orders: [
      { id: "ORD-501", name: "Bhaskar Sahoo", phone: "+91 98240 11004", items: [{ id: "p4", qty: 1 }, { id: "p1", qty: 1 }], total: 1498, payment: "UPI", status: "confirmed", createdAt: now - 20 * HOUR },
      { id: "ORD-502", name: "Lipsa Nayak", phone: "+91 98240 11003", items: [{ id: "p6", qty: 1 }], total: 1899, payment: "Cash on delivery", status: "new", createdAt: now - 4 * HOUR },
    ],
    campaigns: [
      { id: "CMP-W1", name: "Diwali offer – 10% off", audience: "All customers", message: "🪔 Diwali wishes from JK Sports & Wellness! Enjoy 10% off any service with code JK10.", count: 128, delivered: 124, at: now - 14 * 24 * HOUR, channel: "WhatsApp" },
    ],
    activity: [
      { id: "a1", at: now - 8 * MIN, kind: "booking", text: "New WhatsApp enquiry · Home Massage · Pooja Singh" },
      { id: "a2", at: now - 25 * MIN, kind: "booking", text: "New booking request · Rehabilitation Program · Mahesh Dehury" },
      { id: "a3", at: now - 27 * MIN, kind: "start", text: "Manoj Panda started service · Physiotherapy · Rina Mohapatra" },
    ],
    offTrainers: TRAINERS.filter((t) => t.offDuty).map((t) => t.id),
  };
}

/* ---------------------------------- state ---------------------------------- */

let state: ServerState = makeSeed();

function mutate(fn: (s: ServerState) => ServerState) {
  state = fn(state);
  return state;
}

function pushAct(s: ServerState, text: string, kind: string) {
  return [{ id: uid("a"), at: Date.now(), text, kind }, ...s.activity].slice(0, 60);
}

function patchBooking(s: ServerState, id: string, fn: (b: ServerBooking) => ServerBooking) {
  return s.bookings.map((b) => (b.id === id ? fn(b) : b));
}

function normPhone(p: string) {
  return "+91 " + p.replace(/\D/g, "").slice(-10);
}

export function getServerState(): ServerState {
  return state;
}

/* ---------------------------------- actions ---------------------------------- */

export function createBooking(input: {
  serviceSlug: string; mode: Mode; date: string; time: string; sameDay?: boolean;
  therapistPref?: "any" | "male" | "female"; name: string; phone: string; address: string; area: string;
  notes?: string; painAreas?: string[]; coupon?: string; payOnline?: boolean;
}): { booking: ServerBooking; razorpayOrderId?: string } {
  const svc = SERVICES.find((s) => s.id === input.serviceSlug);
  if (!svc) throw new Error("service_not_found");
  if (!svc.modes.includes(input.mode)) throw new Error("mode_not_supported");
  if (!AREAS.includes(input.area)) throw new Error("invalid_area");
  const phoneNorm = normPhone(input.phone);

  let result: { booking: ServerBooking; razorpayOrderId?: string } | null = null;
  mutate((s) => {
    const maxNum = s.bookings.reduce((m, b) => Math.max(m, parseInt(b.id.replace("JK-", ""), 10) || 0), 1000);
    const id = `JK-${maxNum + 1}`;
    const disc = input.coupon && COUPONS[input.coupon.toUpperCase()] ? Math.round(svc.price * COUPONS[input.coupon.toUpperCase()]) : 0;
    let customer = s.customers.find((c) => c.phone === phoneNorm);
    if (!customer) {
      customer = { id: `C-${101 + s.customers.length}`, name: input.name, phone: phoneNorm, area: input.area, address: input.address, notes: "", joined: Date.now() };
    }
    const booking: ServerBooking = {
      id, service: svc.id, customerId: customer.id, name: input.name, phone: phoneNorm, address: input.address, area: input.area,
      mode: input.mode, date: input.date, time: input.time, duration: svc.duration, price: svc.price, discount: disc,
      coupon: disc ? input.coupon!.toUpperCase() : undefined, therapistPref: input.therapistPref ?? "any", sameDay: input.sameDay ?? false,
      notes: input.notes ?? "", painAreas: input.painAreas ?? [], source: "website", status: "new",
      otp: String(1000 + Math.floor(Math.random() * 8999)), createdAt: Date.now(),
      timeline: [{ at: Date.now(), label: "Booking request received" }],
      payment: input.payOnline ? { status: "paid", mode: "online" } : { status: "pending", mode: "none" },
    };
    const cust = customer;
    const next: ServerState = {
      ...s,
      customers: s.customers.some((c) => c.phone === phoneNorm) ? s.customers : [...s.customers, cust],
      bookings: [booking, ...s.bookings],
      activity: pushAct(s, `New booking request · ${svc.name} · ${input.name}`, "booking"),
    };
    state = next;
    result = { booking, razorpayOrderId: input.payOnline ? `rzp_order_${id}` : undefined };
    return next;
  });
  return result!;
}

export function confirmBooking(id: string) {
  mutate((s) => ({ ...s, bookings: patchBooking(s, id, (b) => ({ ...b, status: "confirmed", timeline: [...b.timeline, { at: Date.now(), label: "Confirmed by owner · WhatsApp sent" }] })) }));
}

export function cancelBooking(id: string) {
  mutate((s) => ({ ...s, bookings: patchBooking(s, id, (b) => ({ ...b, status: "cancelled", timeline: [...b.timeline, { at: Date.now(), label: "Cancelled" }] })) }));
}

export function assignTrainer(id: string, trainerId: string) {
  const t = TRAINERS.find((x) => x.id === trainerId);
  if (!t) throw new Error("trainer_not_found");
  if (t.offDuty || state.offTrainers.includes(trainerId)) throw new Error("trainer_unavailable");
  mutate((s) => ({ ...s, bookings: patchBooking(s, id, (b) => ({ ...b, trainerId, status: "assigned", timeline: [...b.timeline, { at: Date.now(), label: `${t.name} assigned` }] })) }));
}

export function markArrived(id: string, otp: string): boolean {
  const b = state.bookings.find((x) => x.id === id);
  if (!b || b.otp !== otp) return false;
  mutate((s) => ({ ...s, bookings: patchBooking(s, id, (x) => ({ ...x, status: "arrived", arrivedAt: Date.now(), timeline: [...x.timeline, { at: Date.now(), label: "Trainer arrived (OTP verified)" }] })) }));
  return true;
}

export function startService(id: string) {
  mutate((s) => ({ ...s, bookings: patchBooking(s, id, (b) => ({ ...b, status: "in_service", startedAt: Date.now(), timeline: [...b.timeline, { at: Date.now(), label: "Service started · timer running" }] })) }));
}

export function completeService(id: string, input: { checklist: string[]; notes?: string; otp: string; collected?: "cash" | "upi" }): boolean {
  const b = state.bookings.find((x) => x.id === id);
  if (!b || b.otp !== input.otp) return false;
  mutate((s) => ({ ...s, bookings: patchBooking(s, id, (x) => ({
    ...x, status: "completed", completedAt: Date.now(), report: { checklist: input.checklist, notes: input.notes ?? "" },
    payment: input.collected && x.payment.status !== "paid" ? { status: "paid", mode: input.collected } : x.payment,
    timeline: [...x.timeline, { at: Date.now(), label: "Service completed · report submitted (OTP verified)" }],
  })) }));
  return true;
}

export function markDeparted(id: string) {
  mutate((s) => ({ ...s, bookings: patchBooking(s, id, (b) => ({ ...b, status: "departed", departedAt: Date.now(), timeline: [...b.timeline, { at: Date.now(), label: "Trainer departed · feedback link sent" }] })) }));
}

export function markPaid(id: string, method: "cash" | "upi") {
  mutate((s) => ({ ...s, bookings: patchBooking(s, id, (b) => ({ ...b, payment: { status: "paid", mode: method } })) }));
}

export function submitReview(id: string, input: { rating: number; punctuality: number; quality: number; behaviour: number; text?: string }) {
  mutate((s) => ({ ...s, bookings: patchBooking(s, id, (b) => ({ ...b, review: { ...input, text: input.text ?? "", at: Date.now() }, timeline: [...b.timeline, { at: Date.now(), label: `Customer review · ${input.rating}★` }] })) }));
}

export function fileComplaint(input: { bookingId?: string; name: string; phone: string; category: string; text: string }): ServerComplaint {
  let result: ServerComplaint | null = null;
  mutate((s) => {
    const c: ServerComplaint = { ...input, id: `CMP-${String(s.complaints.length + 1).padStart(2, "0")}`, status: "new", createdAt: Date.now() };
    result = c;
    return { ...s, complaints: [c, ...s.complaints], activity: pushAct(s, `Complaint filed · ${input.category} · ${input.name}`, "complaint") };
  });
  return result!;
}

export function updateCustomer(id: string, patch: Partial<Pick<ServerCustomer, "notes" | "address" | "area" | "name">>) {
  mutate((s) => ({ ...s, customers: s.customers.map((c) => (c.id === id ? { ...c, ...patch } : c)) }));
}

export function updateComplaint(id: string, patch: Partial<ServerComplaint>) {
  mutate((s) => ({ ...s, complaints: s.complaints.map((c) => (c.id === id ? { ...c, ...patch } : c)) }));
}

export function registerEvent(input: { eventId: string; name: string; phone: string; category: string }): ServerRegistration {
  const ev = EVENTS.find((e) => e.id === input.eventId);
  if (!ev) throw new Error("event_not_found");
  let result: ServerRegistration | null = null;
  mutate((s) => {
    const maxNum = s.registrations.reduce((m, r) => Math.max(m, parseInt(r.id.replace("REG-", ""), 10) || 0), 2000);
    const r: ServerRegistration = { ...input, id: `REG-${maxNum + 1}`, amount: ev.fee, method: "UPI", createdAt: Date.now(), checkedIn: false };
    result = r;
    return { ...s, registrations: [r, ...s.registrations], activity: pushAct(s, `${input.name} registered & paid ₹${ev.fee} · ${ev.name}`, "event") };
  });
  return result!;
}

export function checkInRegistration(id: string) {
  mutate((s) => ({ ...s, registrations: s.registrations.map((r) => (r.id === id ? { ...r, checkedIn: !r.checkedIn } : r)) }));
}

export function placeOrder(input: { name: string; phone: string; items: { id: string; qty: number }[]; payment: string }): ServerOrder {
  const total = input.items.reduce((sum, i) => sum + (PRODUCTS.find((p) => p.id === i.id)?.price ?? 0) * i.qty, 0);
  let result: ServerOrder | null = null;
  mutate((s) => {
    const maxNum = s.orders.reduce((m, o) => Math.max(m, parseInt(o.id.replace("ORD-", ""), 10) || 0), 500);
    const o: ServerOrder = { ...input, total, id: `ORD-${maxNum + 1}`, status: "new", createdAt: Date.now() };
    result = o;
    return { ...s, orders: [o, ...s.orders], activity: pushAct(s, `New store order ${o.id} · ${input.name} · ₹${total}`, "order") };
  });
  return result!;
}

export function setOrderStatus(id: string, status: "new" | "confirmed" | "delivered") {
  mutate((s) => ({ ...s, orders: s.orders.map((o) => (o.id === id ? { ...o, status } : o)) }));
}

export function sendCampaign(input: { name: string; audience: string; message: string; count: number; channel: string }): ServerCampaign {
  let result: ServerCampaign | null = null;
  mutate((s) => {
    const c: ServerCampaign = { ...input, id: uid("CMP-"), delivered: Math.max(0, input.count - Math.floor(input.count * 0.03)), at: Date.now() };
    result = c;
    return { ...s, campaigns: [c, ...s.campaigns], activity: pushAct(s, `${input.channel} campaign "${input.name}" sent to ${input.count} customers`, "message") };
  });
  return result!;
}

export function toggleTrainerOff(id: string) {
  mutate((s) => ({ ...s, offTrainers: s.offTrainers.includes(id) ? s.offTrainers.filter((x) => x !== id) : [...s.offTrainers, id] }));
}

export function setActiveTrainer(id: string) {
  mutate((s) => ({ ...s, activeTrainerId: id }));
}

export function resetServerState() {
  state = makeSeed();
}
