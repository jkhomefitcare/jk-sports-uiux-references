export function cn(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

export function inr(n: number) {
  return "₹" + Math.round(n).toLocaleString("en-IN");
}

const LOCAL_IMAGES = [
  // Service images (8 services × 3 options)
  "/images/services/home-massage.jpg", "/images/services/home-massage-2.jpg", "/images/services/home-massage-3.jpg",
  "/images/services/sports-massage.jpg", "/images/services/sports-massage-2.jpg", "/images/services/sports-massage-3.jpg",
  "/images/services/physiotherapy.jpg", "/images/services/physiotherapy-2.jpg", "/images/services/physiotherapy-3.jpg",
  "/images/services/rehab-program.jpg", "/images/services/rehab-program-2.jpg", "/images/services/rehab-program-3.jpg",
  "/images/services/sports-training.jpg", "/images/services/sports-training-2.jpg", "/images/services/sports-training-3.jpg",
  "/images/services/strength-conditioning.jpg", "/images/services/strength-conditioning-2.jpg", "/images/services/strength-conditioning-3.jpg",
  "/images/services/steam-sauna.jpg", "/images/services/steam-sauna-2.jpg", "/images/services/steam-sauna-3.jpg",
  "/images/services/hospital-care.jpg", "/images/services/hospital-care-2.jpg", "/images/services/hospital-care-3.jpg",
  // Section banner images (10 sections × 3 options)
  "/images/section-banners/yoga-fitness.jpg", "/images/section-banners/yoga-fitness-2.jpg", "/images/section-banners/yoga-fitness-3.jpg",
  "/images/section-banners/massage-therapy.jpg", "/images/section-banners/massage-therapy-2.jpg", "/images/section-banners/massage-therapy-3.jpg",
  "/images/section-banners/endocrine-yoga.jpg", "/images/section-banners/endocrine-yoga-2.jpg", "/images/section-banners/endocrine-yoga-3.jpg",
  "/images/section-banners/hydro-therapy.jpg", "/images/section-banners/hydro-therapy-2.jpg", "/images/section-banners/hydro-therapy-3.jpg",
  "/images/section-banners/medical-rehab.jpg", "/images/section-banners/medical-rehab-2.jpg", "/images/section-banners/medical-rehab-3.jpg",
  "/images/section-banners/mental-stress.jpg", "/images/section-banners/mental-stress-2.jpg", "/images/section-banners/mental-stress-3.jpg",
  "/images/section-banners/misc-therapies.jpg", "/images/section-banners/misc-therapies-2.jpg", "/images/section-banners/misc-therapies-3.jpg",
  "/images/section-banners/pregnancy-care.jpg", "/images/section-banners/pregnancy-care-2.jpg", "/images/section-banners/pregnancy-care-3.jpg",
  "/images/section-banners/weight-management.jpg", "/images/section-banners/weight-management-2.jpg", "/images/section-banners/weight-management-3.jpg",
  "/images/section-banners/yogic-kriya.jpg", "/images/section-banners/yogic-kriya-2.jpg", "/images/section-banners/yogic-kriya-3.jpg",
  // Hero images
  "/images/hero/hero.jpg", "/images/hero/hero-2.jpg", "/images/hero/hero-3.jpg",
];

export function img(id: number, w = 1200, h = 800) {
  return LOCAL_IMAGES[id % LOCAL_IMAGES.length];
}

export function ymd(d: Date) {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

export function addDays(d: Date, n: number) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

export function fmtTime(ms: number) {
  const d = new Date(ms);
  if (isNaN(d.getTime())) return "--:--";
  return d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });
}

export function fmtSlot(t: string | null | undefined) {
  if (!t) return "--:--";
  const [h, m] = t.split(":").map(Number);
  if (h == null || m == null) return "--:--";
  const ap = h >= 12 ? "PM" : "AM";
  const hh = h % 12 === 0 ? 12 : h % 12;
  return `${hh}:${String(m).padStart(2, "0")} ${ap}`;
}

export function fmtDate(s: string | null | undefined) {
  if (!s) return "--";
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
}

export function fmtClock(totalSeconds: number) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(sec).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function ago(ms: number, now: number) {
  const diff = Math.max(0, Math.floor((now - ms) / 60000));
  if (diff < 1) return "just now";
  if (diff < 60) return `${diff} min ago`;
  const h = Math.floor(diff / 60);
  if (h < 24) return `${h} hr ago`;
  return `${Math.floor(h / 24)} d ago`;
}

export function whatsappLink(phone: string, text: string) {
  return `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;
}
