import { img } from "./utils";

export type Mode = "home" | "centre" | "hospital";
export type BStatus =
  | "new"
  | "confirmed"
  | "assigned"
  | "arrived"
  | "in_service"
  | "completed"
  | "departed"
  | "cancelled";

export interface Service {
  id: string;
  name: string;
  tagline: string;
  emoji: string;
  price: number;
  duration: number;
  modes: Mode[];
  image: string;
  description: string;
  includes: string[];
  benefits: string[];
  checklist: string[];
  badge?: string;
}

export const MODE_LABEL: Record<Mode, string> = {
  home: "At my home",
  centre: "JK Centre, Rourkela",
  hospital: "Hospital visit",
};

export const SERVICES: Service[] = [
  {
    id: "home-massage",
    name: "Home Massage",
    tagline: "Swedish & deep-tissue relaxation at your doorstep",
    emoji: "🌿",
    price: 899,
    duration: 60,
    modes: ["home"],
    image: img(7233275),
    badge: "Most booked",
    description:
      "A certified therapist visits your home with a portable massage setup, premium oils and fresh linen. Choose Swedish, deep-tissue or aromatherapy — we tailor pressure to you.",
    includes: ["Certified therapist at your door", "Premium oils & fresh linen", "Swedish / deep-tissue / aroma", "Post-session stretch & hydration tips"],
    benefits: ["Relieves stress & muscle tension", "Improves sleep quality", "Boosts circulation"],
    checklist: ["Neck & shoulders", "Back & spine", "Legs & feet", "Full-body routine", "Aromatherapy oil used"],
  },
  {
    id: "sports-massage",
    name: "Sports Recovery Massage",
    tagline: "Targeted recovery for athletes & weekend warriors",
    emoji: "🏃",
    price: 1199,
    duration: 60,
    modes: ["home", "centre"],
    image: img(6628601),
    description:
      "Deep tissue, trigger-point and stretching work to speed up recovery after matches, training blocks and competitions. Delivered by sports-certified therapists.",
    includes: ["Trigger-point release", "Assisted stretching", "Pre / post-event protocols", "Recovery plan notes"],
    benefits: ["Faster muscle recovery", "Reduced soreness", "Injury-risk screening"],
    checklist: ["Calves & hamstrings", "Quads & hips", "Lower back", "Shoulders & arms", "Assisted stretching"],
  },
  {
    id: "physiotherapy",
    name: "Physiotherapy Session",
    tagline: "One-to-one physio at home, hospital or our centre",
    emoji: "🩺",
    price: 799,
    duration: 45,
    modes: ["home", "centre", "hospital"],
    image: img(20860610),
    description:
      "Assessment, manual therapy and guided exercises from trained physiotherapists for back pain, joint stiffness, post-surgery mobility and sports injuries.",
    includes: ["Initial assessment", "Manual therapy", "Guided exercise plan", "Progress notes shared with you"],
    benefits: ["Pain relief", "Better mobility", "Safer return to activity"],
    checklist: ["Assessment done", "Manual therapy", "Exercise programme", "Home-care advice given", "Pain score recorded"],
  },
  {
    id: "rehab-program",
    name: "Rehabilitation Program",
    tagline: "4-week structured recovery · 12 sessions",
    emoji: "💪",
    price: 4999,
    duration: 60,
    modes: ["home", "centre"],
    image: img(20860596),
    badge: "Programme",
    description:
      "A complete multi-week plan: initial assessment, 3 sessions every week, weekly progress check-ins and a personalised home-exercise routine. Best for post-injury and post-surgery recovery.",
    includes: ["12 supervised sessions", "Weekly progress check-in", "Personal home-exercise plan", "Dedicated care-team trainer"],
    benefits: ["Structured recovery", "Measured progress", "One trainer throughout"],
    checklist: ["Assessment / re-assessment", "Strength work", "Mobility work", "Home-plan reviewed", "Pain score recorded"],
  },
  {
    id: "sports-training",
    name: "Personal Sports Training",
    tagline: "Cricket, football, athletics & fitness coaching",
    emoji: "🏏",
    price: 599,
    duration: 60,
    modes: ["home", "centre"],
    image: img(4148940),
    description:
      "One-on-one coaching with a certified trainer — skills, conditioning and fitness plans designed for your sport and your goals. Kids, teens and adults welcome.",
    includes: ["Skill & drill coaching", "Fitness assessment", "Personal plan", "Progress tracking"],
    benefits: ["Skill improvement", "Better stamina", "Injury prevention"],
    checklist: ["Warm-up", "Skill drills", "Conditioning", "Cool-down", "Plan updated"],
  },
  {
    id: "strength-conditioning",
    name: "Strength & Conditioning",
    tagline: "Build strength with a trainer who comes to you",
    emoji: "🏋️",
    price: 699,
    duration: 60,
    modes: ["home", "centre"],
    image: img(416754),
    description:
      "Progressive strength programmes using minimal equipment — we bring bands, dumbbells and mats to your home, or train at our Rourkela centre.",
    includes: ["Programme design", "Equipment provided", "Form correction", "Monthly body check"],
    benefits: ["Lean muscle & strength", "Posture improvement", "Sustainable habits"],
    checklist: ["Warm-up", "Main lifts", "Accessory work", "Mobility", "Next-session plan"],
  },
  {
    id: "steam-sauna",
    name: "Steam & Sauna",
    tagline: "Detox, relax & recover at our Rourkela centre",
    emoji: "♨️",
    price: 499,
    duration: 30,
    modes: ["centre"],
    image: img(23330922),
    description:
      "Private steam and sauna cabins at the JK centre. Perfect post-workout or as a relaxing add-on to a massage session. Towels and refreshments included.",
    includes: ["Private cabin", "Towels & amenities", "Herbal tea", "Attendant on call"],
    benefits: ["Muscle relaxation", "Skin cleansing", "Stress relief"],
    checklist: ["Cabin prepared", "Safety briefing", "Session monitored", "Hydration provided"],
  },
  {
    id: "hospital-care",
    name: "Hospital & Elder-Care Visit",
    tagline: "Gentle therapy for patients & seniors, wherever they are",
    emoji: "🏥",
    price: 999,
    duration: 60,
    modes: ["hospital", "home"],
    image: img(13538710),
    description:
      "Trained therapists visit hospitals, nursing homes or family homes for gentle mobility work, bed-side physiotherapy and relaxation therapy for elders.",
    includes: ["Gentle mobility therapy", "Bed-side physiotherapy", "Caregiver guidance", "Report to family"],
    benefits: ["Maintains mobility", "Comfort & dignity", "Peace of mind for family"],
    checklist: ["Vitals noted", "Mobility therapy", "Comfort therapy", "Caregiver briefed", "Report shared"],
  },
];

export function serviceOf(id: string): Service {
  return SERVICES.find((s) => s.id === id) ?? SERVICES[0];
}

export interface Trainer {
  id: string;
  name: string;
  gender: "m" | "f";
  role: string;
  specialties: string[];
  services: string[];
  exp: number;
  rating: number;
  reviews: number;
  languages: string[];
  area: string;
  phone: string;
  jobsDone: number;
  offDuty?: boolean;
  color: string;
  bio: string;
  photo?: string;
}

export const TRAINERS: Trainer[] = [
  { id: "t1", name: "Arun Kumar", gender: "m", role: "Sports Massage Therapist", specialties: ["Sports massage", "Deep tissue"], services: ["home-massage", "sports-massage", "steam-sauna"], exp: 6, rating: 4.9, reviews: 214, languages: ["English", "Hindi", "Odia"], area: "Sector 5", phone: "+91 98765 43201", jobsDone: 412, color: "#648761", bio: "Certified sports massage therapist, ex state-level athlete trainer." },
  { id: "t2", name: "Priya Das", gender: "f", role: "Physiotherapist (BPT)", specialties: ["Back pain", "Post-surgery rehab"], services: ["physiotherapy", "rehab-program", "hospital-care"], exp: 8, rating: 4.9, reviews: 189, languages: ["English", "Odia"], area: "Civil Township", phone: "+91 98765 43202", jobsDone: 366, color: "#c97b5a", bio: "BPT with 8 years in orthopaedic and neuro rehabilitation." },
  { id: "t3", name: "Rakesh Nayak", gender: "m", role: "Sports Trainer", specialties: ["Cricket", "Athletics"], services: ["sports-training", "strength-conditioning", "sports-massage"], exp: 7, rating: 4.7, reviews: 143, languages: ["Hindi", "Odia"], area: "Udit Nagar", phone: "+91 98765 43203", jobsDone: 298, color: "#4e6c4d", bio: "NIS-certified coach, trains school and district level players." },
  { id: "t4", name: "Sunita Mohanty", gender: "f", role: "Wellness Therapist", specialties: ["Swedish massage", "Aromatherapy"], services: ["home-massage", "steam-sauna"], exp: 5, rating: 4.8, reviews: 176, languages: ["English", "Hindi", "Odia"], area: "Sector 7", phone: "+91 98765 43204", jobsDone: 331, color: "#a6788f", bio: "Spa-trained therapist specialising in relaxation and women's wellness." },
  { id: "t5", name: "Deepak Sahu", gender: "m", role: "Strength Coach", specialties: ["Strength", "Weight management"], services: ["strength-conditioning", "sports-training"], exp: 4, rating: 4.6, reviews: 98, languages: ["Hindi", "Odia"], area: "Chhend Colony", phone: "+91 98765 43205", jobsDone: 187, color: "#6c7ea8", bio: "Certified strength & conditioning coach focused on beginner-friendly programmes." },
  { id: "t6", name: "Manoj Panda", gender: "m", role: "Physiotherapist (MPT)", specialties: ["Sports injuries", "Joint pain"], services: ["physiotherapy", "rehab-program", "sports-massage"], exp: 9, rating: 4.8, reviews: 207, languages: ["English", "Odia"], area: "Basanti Colony", phone: "+91 98765 43206", jobsDone: 401, color: "#8a7a4e", bio: "MPT (Sports) — worked with district football and hockey teams." },
  { id: "t7", name: "Ritu Behera", gender: "f", role: "Elder-Care Therapist", specialties: ["Elder care", "Bed-side physio"], services: ["hospital-care", "physiotherapy", "home-massage"], exp: 6, rating: 4.9, reviews: 121, languages: ["English", "Hindi", "Odia"], area: "Koel Nagar", phone: "+91 98765 43207", jobsDone: 244, color: "#b0725e", bio: "Compassionate caregiver therapist, trained in geriatric rehabilitation." },
  { id: "t8", name: "Sourav Mishra", gender: "m", role: "Athletics Coach", specialties: ["Running", "Football"], services: ["sports-training", "strength-conditioning"], exp: 5, rating: 4.7, reviews: 86, languages: ["Hindi", "English"], area: "Fertilizer Township", phone: "+91 98765 43208", jobsDone: 156, color: "#5f8f8a", bio: "Former district-level footballer turned fitness coach." },
  { id: "t9", name: "Anita Kerketta", gender: "f", role: "Massage Therapist", specialties: ["Deep tissue", "Prenatal care"], services: ["home-massage", "steam-sauna", "hospital-care"], exp: 7, rating: 4.8, reviews: 133, languages: ["Hindi", "Odia"], area: "Panposh", phone: "+91 98765 43209", jobsDone: 276, offDuty: true, color: "#9a6b9a", bio: "Experienced therapist known for gentle, effective deep-tissue work." },
  { id: "t10", name: "Bikash Oram", gender: "m", role: "Rehab Assistant", specialties: ["Mobility", "Stretching"], services: ["rehab-program", "physiotherapy", "sports-massage"], exp: 3, rating: 4.5, reviews: 54, languages: ["Hindi", "Odia"], area: "Bisra Road", phone: "+91 98765 43210", jobsDone: 98, color: "#7a8f5e", bio: "Rehab assistant supporting multi-week recovery programmes." },
];

export const AREAS = [
  "Sector 1", "Sector 5", "Sector 7", "Sector 19", "Civil Township", "Udit Nagar", "Chhend Colony",
  "Basanti Colony", "Panposh", "Koel Nagar", "Fertilizer Township", "Bisra Road", "Other (Rourkela)",
];

/**
 * Locality pages with live /areas/[slug] routes — slug must match the keys
 * in src/app/(site)/areas/[slug]/page.tsx AREA_DATA (note "uditnagar").
 * Single source for footer links, FAQ chips, and the sitemap.
 */
export const SERVICE_AREAS = [
  { name: "Sector 5", slug: "sector-5" },
  { name: "Civil Township", slug: "civil-township" },
  { name: "Chhend Colony", slug: "chhend-colony" },
  { name: "Koel Nagar", slug: "koel-nagar" },
  { name: "Udit Nagar", slug: "uditnagar" },
  { name: "Bondamunda", slug: "bondamunda" },
  { name: "Basanti Colony", slug: "basanti-colony" },
  { name: "Vedvyas", slug: "vedvyas" },
  { name: "Kalunga", slug: "kalunga" },
  { name: "Raghunathpali", slug: "raghunathpali" },
  { name: "Panposh", slug: "panposh" },
];

export const TIME_SLOTS = ["07:00", "08:00", "09:00", "10:00", "11:00", "12:00", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00"];

export const PAIN_AREAS = ["Neck", "Shoulders", "Upper back", "Lower back", "Hips", "Knees", "Legs", "Feet", "Arms / wrists"];

export interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  mrp: number;
  emoji: string;
  stock: number;
  tint: string;
  blurb: string;
}

export const PRODUCTS: Product[] = [
  { id: "p1", name: "Premium Yoga Mat 6mm", category: "Fitness", price: 799, mrp: 1099, emoji: "🧘", stock: 24, tint: "#e4ebe0", blurb: "Non-slip, eco-friendly TPE" },
  { id: "p2", name: "Resistance Bands Set (5)", category: "Fitness", price: 599, mrp: 799, emoji: "🪢", stock: 40, tint: "#f6e4da", blurb: "Five resistance levels" },
  { id: "p3", name: "Adjustable Dumbbells 20kg", category: "Strength", price: 2499, mrp: 3199, emoji: "🏋️", stock: 11, tint: "#e9e4f0", blurb: "Quick-lock plates" },
  { id: "p4", name: "Foam Roller – Deep Tissue", category: "Recovery", price: 699, mrp: 899, emoji: "🧱", stock: 30, tint: "#e4eef0", blurb: "Textured recovery roller" },
  { id: "p5", name: "Massage Gun Pro", category: "Recovery", price: 3299, mrp: 4499, emoji: "🔫", stock: 8, tint: "#f0ece0", blurb: "6 heads · 30 speeds" },
  { id: "p6", name: "Kashmir Willow Cricket Bat", category: "Sports", price: 1899, mrp: 2400, emoji: "🏏", stock: 9, tint: "#f6ead4", blurb: "Grade-1 willow" },
  { id: "p7", name: "Match Football – Size 5", category: "Sports", price: 899, mrp: 1200, emoji: "⚽", stock: 18, tint: "#e4ebe0", blurb: "Hand-stitched, match grade" },
  { id: "p8", name: "Knee Support Brace", category: "Rehab", price: 549, mrp: 799, emoji: "🦵", stock: 22, tint: "#f6e4da", blurb: "Breathable compression" },
];

export interface EventItem {
  id: string;
  name: string;
  type: "Competition" | "Workshop" | "Fitness Run" | "Challenge";
  fee: number;
  date: string;
  deadline: string;
  venue: string;
  max: number;
  base: number;
  image: string;
  description: string;
  categories: string[];
  highlights: string[];
  earlyBird?: string;
}

export const EVENTS: EventItem[] = [
  {
    id: "e1", name: "Rourkela Fitness Challenge 2026", type: "Challenge", fee: 299, date: "2026-12-20", deadline: "2026-12-15",
    venue: "Biju Patnaik Stadium, Rourkela", max: 100, base: 54, image: img(30994841),
    description: "A one-day multi-station fitness challenge — strength, stamina and agility. Individual and team categories, medals for top three and certificates for every finisher.",
    categories: ["Men (18–35)", "Women (18–35)", "Masters (35+)", "Team of 3"],
    highlights: ["Digital certificate for all", "Free recovery massage booth", "Medals & trophies", "T-shirt included"],
    earlyBird: "Early-bird ₹249 till 5 Dec",
  },
  {
    id: "e2", name: "Rourkela 5K Wellness Run", type: "Fitness Run", fee: 199, date: "2027-01-10", deadline: "2027-01-05",
    venue: "Hockey Stadium Loop, Rourkela", max: 300, base: 118, image: img(10313667),
    description: "A friendly 5K community run for all fitness levels with timed results, post-run stretch zone and a JK physiotherapist on-site.",
    categories: ["5K Run", "5K Walk", "Kids 1.5K"],
    highlights: ["Timing chip", "Hydration points", "Finisher medal", "On-site physio"],
  },
  {
    id: "e3", name: "Sports Injury Prevention Workshop", type: "Workshop", fee: 499, date: "2026-12-19", deadline: "2026-12-16",
    venue: "JK Centre, Rourkela", max: 40, base: 29, image: img(13538710),
    description: "A hands-on workshop for athletes, parents and coaches — warm-up science, taping basics, early injury signs and return-to-play guidance with our physiotherapists.",
    categories: ["Athlete", "Coach", "Parent"],
    highlights: ["Hands-on practice", "Take-home guide", "Certificate", "Q&A with physios"],
  },
  {
    id: "e4", name: "Back-Pain Rehab Workshop", type: "Workshop", fee: 349, date: "2026-12-13", deadline: "2026-12-10",
    venue: "JK Centre, Rourkela", max: 30, base: 12, image: img(20860596),
    description: "Desk-job back pain? Learn posture fixes, mobility drills and a daily 10-minute routine taught by our physio team.",
    categories: ["Beginner", "Office-goer"],
    highlights: ["Personal posture check", "10-minute daily routine", "Printed plan", "Free 15-min consult"],
  },
];

export interface Post {
  id: string;
  title: string;
  tag: string;
  date: string;
  excerpt: string;
  image: string;
}

export const POSTS: Post[] = [
  { id: "b1", title: "5 recovery habits every weekend athlete should follow", tag: "Recovery", date: "18 Nov 2026", excerpt: "From sleep to stretching and when to book a sports massage — a physio-approved checklist.", image: img(6628601, 800, 500) },
  { id: "b2", title: "JK Home Fitcare opens steam & sauna at Rourkela centre", tag: "News", date: "10 Nov 2026", excerpt: "Private cabins now open from 9 AM. Book as a standalone session or add to a massage.", image: img(37816601, 800, 500) },
  { id: "b3", title: "Back pain at your desk? Try this 10-minute routine", tag: "Physio tips", date: "02 Nov 2026", excerpt: "Three simple mobility drills our physiotherapists recommend to office-goers.", image: img(20860610, 800, 500) },
];

export const GALLERY = [
  img(7233275, 700, 700), img(10313667, 700, 500), img(20860610, 700, 560), img(4148940, 700, 480),
  img(23330922, 700, 700), img(6628601, 700, 520), img(30994841, 700, 560), img(13538710, 700, 500),
];

export const TESTIMONIALS = [
  { name: "Sneha Patra", area: "Sector 5", text: "Booked at 9 AM, therapist reached by noon. Professional, punctual and the OTP check-in made my family feel safe.", rating: 5, service: "Home Massage" },
  { name: "Ashok Rath", area: "Civil Township", text: "My father's post-surgery physio is going wonderfully. Priya ma'am is patient and the progress notes are clear.", rating: 5, service: "Physiotherapy" },
  { name: "Lipsa Nayak", area: "Udit Nagar", text: "My son trains cricket with Rakesh sir at home. Improvement in just a month!", rating: 5, service: "Sports Training" },
  { name: "Dr. S. Mishra", area: "Panposh", text: "Transparent pricing and WhatsApp updates at every step. Rare to see this in Rourkela.", rating: 4, service: "Sports Massage" },
];

export const FAQS = [
  { q: "How does booking work?", a: "Choose a service, pick a date & time, enter your address. Our team confirms on WhatsApp, assigns a verified trainer, and you get an arrival OTP." },
  { q: "Can I choose my therapist?", a: "You can set a preference (male / female / no preference). The owner confirms and assigns the best-matched trainer for your area and service." },
  { q: "How do I pay?", a: "Pay after the session by cash or UPI, or pay online securely in advance with Razorpay. Prices are fully transparent — no hidden fees." },
  { q: "Is the trainer verified?", a: "Yes. Every trainer is ID-verified and you share a one-time OTP at arrival and completion so the visit is logged accurately." },
];

export const COUPONS: Record<string, number> = { JK10: 0.1 };

export const OWNER_PHONE = "919776414450";
export const BUSINESS = {
  name: "JK Home Fitcare",
  city: "Rourkela, Odisha",
  phone: "+91 97764 14450",
  email: "hello@jkhomefitcare.in",
  address: "Gopabandhu Palli, near Electry Office, Rourkela, Odisha 769001",
  coords: "22.2312786,84.866736",
  hours: "9 AM – 9 PM",
};
