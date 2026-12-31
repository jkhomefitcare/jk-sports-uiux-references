import { img } from "./utils";

export type Mode = "home" | "centre" | "hospital";
export type ServiceCategory =
  | "Yoga"
  | "Massage"
  | "Therapy"
  | "Rehab"
  | "Pregnancy"
  | "Mental Health"
  | "Fitness";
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
  category: ServiceCategory;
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
  isOffer?: boolean;
  group?: string;
}

/** Public filter categories, in pill order. Single list shared by the
 *  admin category dropdown, API validation and the /services filters. */
export const SERVICE_CATEGORIES: ServiceCategory[] = [
  "Yoga",
  "Massage",
  "Therapy",
  "Rehab",
  "Pregnancy",
  "Mental Health",
  "Fitness",
];

export const MODE_LABEL: Record<Mode, string> = {
  home: "At my home",
  centre: "JK Centre, Rourkela",
  hospital: "Hospital visit",
};

type ChartGroupKey =
  | "yoga"
  | "massage"
  | "endocrine"
  | "weight"
  | "kriya"
  | "hydro"
  | "rehab"
  | "pregnancy"
  | "mental"
  | "misc";

type ChartGroupContent = Pick<
  Service,
  "category" | "emoji" | "image" | "description" | "includes" | "benefits" | "checklist"
>;

type ChartServiceInput = Pick<
  Service,
  "id" | "name" | "tagline" | "price" | "duration" | "modes"
> &
  Partial<Pick<Service, "emoji" | "image">>;

const CHART_DISTINCT_IMAGES = [
  3727667, 4166184, 3577712, 2672737, 2960221, 2106176, 3580036, 3746487, 4165162, 2673510,
  3009443, 3739246, 4164309, 2652932, 3757736, 2754547, 4158323, 3748691, 2672553, 3576878,
  4162054, 3758218, 2738664, 4158324, 3748692, 2672554, 3576879, 4162055, 3757737, 2754548,
  4158325, 3748693, 2672555, 3576880, 4162056, 3758219, 2738665, 4158326, 3748694, 2672556,
  3576881, 4162057, 3757738, 2754549, 4158327, 3748695, 2672557, 3576882, 4162058,
];
let chartImageIndex = 0;
function nextChartImage(): number {
  const id = CHART_DISTINCT_IMAGES[chartImageIndex % CHART_DISTINCT_IMAGES.length];
  chartImageIndex += 1;
  return id;
}

const GROUP_MODE: Mode[] = ["centre"];
const INDIVIDUAL_MODES: Mode[] = ["home", "centre"];

const CHART_GROUPS: Record<ChartGroupKey, ChartGroupContent> = {
  yoga: {
    category: "Yoga",
    emoji: "🧘",
    image: "/images/section-banners/yoga-fitness.jpg",
    description:
      "Structured yoga classes that combine movement, breathwork (pranayama) and posture work (asana). Build flexibility, stamina and core strength with a supervised plan.",
    includes: ["Initial assessment", "Guided yoga sessions", "Pranayama and asana practice", "Progress check-ins"],
    benefits: ["Better flexibility", "More stamina", "Stronger core"],
    checklist: ["Warm-up", "Asana practice", "Pranayama", "Cool-down", "Progress noted"],
  },
  massage: {
    category: "Massage",
    emoji: "💆",
    image: "/images/section-banners/massage-therapy.jpg",
    description:
      "Targeted manual and oil-based bodywork to release muscular tension, improve circulation and support recovery. The therapist adjusts pressure to your comfort.",
    includes: ["Consultation and pressure check", "Therapist at your home or the JK Centre", "Premium oil or dry technique", "Aftercare advice"],
    benefits: ["Relieves muscle tension", "Improves circulation", "Supports recovery"],
    checklist: ["Consultation done", "Target areas treated", "Pressure checked", "Aftercare advice given"],
  },
  endocrine: {
    category: "Therapy",
    emoji: "🩺",
    image: "/images/section-banners/endocrine-yoga.jpg",
    description:
      "One-on-one therapeutic yoga for hormonal balance, metabolic regulation and gland support. The plan is adjusted to your condition and progress.",
    includes: ["Condition assessment", "Personalised yoga plan", "Guided 60-min sessions", "Progress review"],
    benefits: ["Supports hormonal balance", "Improves metabolic health", "One-to-one guidance"],
    checklist: ["Assessment done", "Yoga plan taught", "Breathwork practised", "Progress reviewed"],
  },
  weight: {
    category: "Therapy",
    emoji: "⚖️",
    image: "/images/section-banners/weight-management.jpg",
    description:
      "An individual weight-management programme built around your metabolic and endocrine needs. It combines supervised movement, yoga and lifestyle guidance.",
    includes: ["Initial assessment", "Personalised movement plan", "Guided sessions", "Progress tracking"],
    benefits: ["Supports healthy weight loss", "Improves energy", "Builds lasting habits"],
    checklist: ["Assessment done", "Goal discussed", "Session completed", "Progress noted"],
  },
  kriya: {
    category: "Therapy",
    emoji: "💧",
    image: "/images/section-banners/yogic-kriya.jpg",
    description:
      "A traditional supervised yogic cleansing (Shatkarma) procedure. A trained therapist guides the technique safely and explains the aftercare.",
    includes: ["Safety screening", "Supervised cleansing procedure", "Step-by-step guidance", "Aftercare instructions"],
    benefits: ["Supports internal cleansing", "Improves breath awareness", "Guided and safe practice"],
    checklist: ["Screening done", "Procedure explained", "Technique completed", "Aftercare explained"],
  },
  hydro: {
    category: "Therapy",
    emoji: "♨️",
    image: "/images/section-banners/hydro-therapy.jpg",
    description:
      "Therapeutic water and steam therapy to support detoxification, ease joint stiffness and improve circulation. A therapist supervises your comfort and safety.",
    includes: ["Therapist supervision", "Water or steam setup", "Comfort and safety check", "Aftercare guidance"],
    benefits: ["Eases joint stiffness", "Supports circulation", "Relaxation and recovery"],
    checklist: ["Safety check", "Session completed", "Hydration provided", "Aftercare explained"],
  },
  rehab: {
    category: "Rehab",
    emoji: "🩺",
    image: "/images/section-banners/medical-rehab.jpg",
    description:
      "A long-term one-on-one rehabilitation programme for post-surgical recovery, neurological conditions and chronic joint or spinal problems. It includes 60 supervised sessions over 3 months.",
    includes: ["Initial assessment", "60 supervised sessions", "Individual rehab plan", "Progress reviews"],
    benefits: ["Restores mobility", "Improves strength", "Supports safe recovery"],
    checklist: ["Assessment done", "Mobility work", "Strengthening", "Progress recorded"],
  },
  pregnancy: {
    category: "Pregnancy",
    emoji: "🤰",
    image: "/images/section-banners/pregnancy-care.jpg",
    description:
      "A trimester-specific prenatal or postnatal movement programme. It includes 60 supervised sessions over 3 months, adjusted to your stage and comfort.",
    includes: ["Initial assessment", "60 guided sessions", "Safe movement plan", "Progress check-ins"],
    benefits: ["Builds maternal strength", "Improves comfort", "Supports pelvic recovery"],
    checklist: ["Comfort check", "Safe movement", "Breathing work", "Progress noted"],
  },
  mental: {
    category: "Mental Health",
    emoji: "🧠",
    image: "/images/section-banners/mental-stress.jpg",
    description:
      "A mind-body programme that combines relaxation, breathwork and therapeutic guidance. It includes 20 sessions over 30 days.",
    includes: ["Initial assessment", "20 guided sessions", "Breathwork and relaxation", "Progress reviews"],
    benefits: ["Reduces stress", "Improves sleep", "Builds coping routines"],
    checklist: ["Assessment done", "Breathing practice", "Relaxation practice", "Progress noted"],
  },
  misc: {
    category: "Therapy",
    emoji: "✨",
    image: "/images/section-banners/misc-therapies.jpg",
    description:
      "A specialised therapy or custom-duration individual package. A trained therapist confirms your plan and session duration at assessment.",
    includes: ["Initial assessment", "Supervised session", "Personalised plan", "Aftercare guidance"],
    benefits: ["Targeted treatment", "Relief and relaxation", "One-to-one care"],
    checklist: ["Assessment done", "Procedure explained", "Session completed", "Aftercare given"],
  },
};

const groupImageCounter: Record<ChartGroupKey, number> = {
  yoga: 0, massage: 0, endocrine: 0, weight: 0, kriya: 0, hydro: 0, rehab: 0, pregnancy: 0, mental: 0, misc: 0,
};

function chartService(group: ChartGroupKey, input: ChartServiceInput): Service {
  const base = CHART_GROUPS[group].image;
  const groupImages = [base, base.replace(".jpg", "-2.jpg"), base.replace(".jpg", "-3.jpg")];
  const idx = groupImageCounter[group]++ % 3;
  return {
    ...CHART_GROUPS[group],
    ...input,
    image: input.image ?? groupImages[idx],
    modes: [...input.modes],
    group,
  };
}

const CHART_SERVICES: Service[] = [
  // 1. Yoga Fitness Classes
  chartService("yoga", {
    id: "group-yoga-1-month",
    name: "Group Yoga (1 Month)",
    tagline: "60-min group classes · 20 sessions across 30 days",
    price: 1000,
    duration: 60,
    modes: GROUP_MODE,
  }),
  chartService("yoga", {
    id: "group-yoga-3-months",
    name: "Group Yoga (3 Months)",
    tagline: "60-min group classes · 60 sessions across 3 months",
    price: 2000,
    duration: 60,
    modes: GROUP_MODE,
  }),
  chartService("yoga", {
    id: "personalised-trainers-15-days",
    name: "Personalised Trainers (15 Days)",
    tagline: "1-on-1 yoga coaching · 10 sessions over 15 days",
    price: 6000,
    duration: 60,
    modes: INDIVIDUAL_MODES,
  }),
  chartService("yoga", {
    id: "personalised-trainers-1-month",
    name: "Personalised Trainers (1 Month)",
    tagline: "1-on-1 yoga coaching · 20 sessions over 30 days",
    price: 10000,
    duration: 60,
    modes: INDIVIDUAL_MODES,
  }),
  chartService("yoga", {
    id: "personalised-trainers-3-months",
    name: "Personalised Trainers (3 Months)",
    tagline: "1-on-1 yoga coaching · 60 sessions over 3 months",
    price: 20000,
    duration: 60,
    modes: INDIVIDUAL_MODES,
  }),

  // 2. Massage Therapy
  chartService("massage", {
    id: "ayurvedic-massage",
    name: "Ayurvedic Massage (Oil-Based)",
    tagline: "Traditional oil-based massage · 60-min session",
    price: 2000,
    duration: 60,
    modes: INDIVIDUAL_MODES,
  }),
  chartService("massage", {
    id: "acupressure-massage",
    name: "Acupressure Massage (Dry)",
    tagline: "Dry pressure-point massage · 60-min session",
    price: 2000,
    duration: 60,
    modes: INDIVIDUAL_MODES,
  }),
  chartService("massage", {
    id: "sports-massage-oil-dry",
    name: "Sports Massage (Oil / Dry)",
    tagline: "Sports recovery massage · oil or dry · 60 min",
    price: 2000,
    duration: 60,
    modes: INDIVIDUAL_MODES,
  }),
  chartService("massage", {
    id: "marma-point-massage",
    name: "Marma Point Massage (Oil-Based)",
    tagline: "Oil-based Marma point therapy · 60-min session",
    price: 2000,
    duration: 60,
    modes: INDIVIDUAL_MODES,
  }),
  chartService("massage", {
    id: "flexi-stretching-massage",
    name: "Flexi-Stretching Massage (Dry)",
    tagline: "Dry assisted stretching · 30-min session",
    price: 1000,
    duration: 30,
    modes: INDIVIDUAL_MODES,
  }),

  // 3. Yogic Therapy for Endocrine Problems
  chartService("endocrine", {
    id: "diabetes-management-1-month",
    name: "Diabetes Management (1 Month)",
    tagline: "Therapeutic yoga for diabetes · 20 sessions over 30 days",
    price: 10000,
    duration: 60,
    modes: INDIVIDUAL_MODES,
  }),
  chartService("endocrine", {
    id: "diabetes-management-3-months",
    name: "Diabetes Management (3 Months)",
    tagline: "Therapeutic yoga for diabetes · 60 sessions over 3 months",
    price: 20000,
    duration: 60,
    modes: INDIVIDUAL_MODES,
  }),
  chartService("endocrine", {
    id: "thyroid-management-1-month",
    name: "Thyroid Management (1 Month)",
    tagline: "Therapeutic yoga for thyroid · 20 sessions over 30 days",
    price: 10000,
    duration: 60,
    modes: INDIVIDUAL_MODES,
  }),
  chartService("endocrine", {
    id: "thyroid-management-3-months",
    name: "Thyroid Management (3 Months)",
    tagline: "Therapeutic yoga for thyroid · 60 sessions over 3 months",
    price: 20000,
    duration: 60,
    modes: INDIVIDUAL_MODES,
  }),
  chartService("endocrine", {
    id: "other-endocrine-conditions-1-month",
    name: "Other Endocrine Conditions (1 Month)",
    tagline: "Therapeutic yoga for endocrine health · 20 sessions over 30 days",
    price: 10000,
    duration: 60,
    modes: INDIVIDUAL_MODES,
  }),
  chartService("endocrine", {
    id: "other-endocrine-conditions-3-months",
    name: "Other Endocrine Conditions (3 Months)",
    tagline: "Therapeutic yoga for endocrine health · 60 sessions over 3 months",
    price: 20000,
    duration: 60,
    modes: INDIVIDUAL_MODES,
  }),

  // 4. Weight Management
  chartService("weight", {
    id: "diabetes-linked-weight-program-1-month",
    name: "Diabetes-Linked Weight Program (1 Month)",
    tagline: "Supervised weight programme · 20 sessions over 30 days",
    price: 10000,
    duration: 60,
    modes: INDIVIDUAL_MODES,
  }),
  chartService("weight", {
    id: "diabetes-linked-weight-program-3-months",
    name: "Diabetes-Linked Weight Program (3 Months)",
    tagline: "Supervised weight programme · 60 sessions over 3 months",
    price: 20000,
    duration: 60,
    modes: INDIVIDUAL_MODES,
  }),
  chartService("weight", {
    id: "thyroid-linked-weight-program-1-month",
    name: "Thyroid-Linked Weight Program (1 Month)",
    tagline: "Supervised weight programme · 20 sessions over 30 days",
    price: 10000,
    duration: 60,
    modes: INDIVIDUAL_MODES,
  }),
  chartService("weight", {
    id: "thyroid-linked-weight-program-3-months",
    name: "Thyroid-Linked Weight Program (3 Months)",
    tagline: "Supervised weight programme · 60 sessions over 3 months",
    price: 20000,
    duration: 60,
    modes: INDIVIDUAL_MODES,
  }),

  // 5. Yogic Kriya (Shatkarma / Cleansing Procedures)
  chartService("kriya", {
    id: "neti-jal-sutra",
    name: "Neti (Jal / Sutra)",
    tagline: "Supervised nasal cleansing · 60-min session",
    price: 500,
    duration: 60,
    modes: INDIVIDUAL_MODES,
  }),
  chartService("kriya", {
    id: "nauli",
    name: "Nauli",
    tagline: "Supervised abdominal cleansing · 60-min session",
    price: 500,
    duration: 60,
    modes: INDIVIDUAL_MODES,
  }),
  chartService("kriya", {
    id: "dhauti",
    name: "Dhauti",
    tagline: "Supervised digestive cleansing · 60-min session",
    price: 1000,
    duration: 60,
    modes: INDIVIDUAL_MODES,
  }),
  chartService("kriya", {
    id: "basti",
    name: "Basti",
    tagline: "Supervised yogic cleansing · 60-min session",
    price: 1000,
    duration: 60,
    modes: INDIVIDUAL_MODES,
  }),
  chartService("kriya", {
    id: "trataka",
    name: "Trataka",
    tagline: "Guided visual focus practice · 60-min session",
    price: 1000,
    duration: 60,
    modes: INDIVIDUAL_MODES,
  }),
  chartService("kriya", {
    id: "kunjal",
    name: "Kunjal",
    tagline: "Supervised stomach cleansing · 60-min session",
    price: 1000,
    duration: 60,
    modes: INDIVIDUAL_MODES,
  }),

  // 6. Hydro / Water-Based Therapy
  chartService("hydro", {
    id: "steam-bath-therapy",
    name: "Steam Bath Therapy (Steam + Oil)",
    tagline: "Steam and oil therapy · 60-min session",
    price: 2000,
    duration: 60,
    modes: INDIVIDUAL_MODES,
  }),
  chartService("hydro", {
    id: "spine-jet-massage",
    name: "Spine Jet Massage (Water-Based)",
    tagline: "Water-based spine therapy · 30-min session",
    price: 1000,
    duration: 30,
    modes: INDIVIDUAL_MODES,
  }),
  chartService("hydro", {
    id: "kati-snan",
    name: "Kati Snan (Hip-Bath)",
    tagline: "Therapeutic hip bath · 30-min session",
    price: 1000,
    duration: 30,
    modes: INDIVIDUAL_MODES,
  }),

  // 7. Special Medical Packages (Rehabilitation)
  chartService("rehab", {
    id: "post-orthopedic-surgery-rehab",
    name: "Post-Orthopedic Surgery Rehabilitation",
    tagline: "1-on-1 rehab after orthopaedic surgery · 60 sessions over 3 months",
    price: 20000,
    duration: 45,
    modes: INDIVIDUAL_MODES,
  }),
  chartService("rehab", {
    id: "neuro-rehabilitation",
    name: "Neuro Rehabilitation",
    tagline: "1-on-1 neurological rehab · 60 sessions over 3 months",
    price: 20000,
    duration: 45,
    modes: INDIVIDUAL_MODES,
  }),
  chartService("rehab", {
    id: "frozen-shoulder-rehab",
    name: "Frozen Shoulder Rehabilitation",
    tagline: "1-on-1 shoulder rehab · 60 sessions over 3 months",
    price: 20000,
    duration: 45,
    modes: INDIVIDUAL_MODES,
  }),
  chartService("rehab", {
    id: "arthritis-management",
    name: "Arthritis Management",
    tagline: "1-on-1 arthritis care · 60 sessions over 3 months",
    price: 20000,
    duration: 45,
    modes: INDIVIDUAL_MODES,
  }),
  chartService("rehab", {
    id: "spinal-rehabilitation",
    name: "Spinal Rehabilitation",
    tagline: "1-on-1 spinal rehab · 60 sessions over 3 months",
    price: 20000,
    duration: 45,
    modes: INDIVIDUAL_MODES,
  }),
  chartService("rehab", {
    id: "post-general-surgery-rehab",
    name: "Post-General Surgery Rehabilitation",
    tagline: "1-on-1 rehab after general surgery · 60 sessions over 3 months",
    price: 20000,
    duration: 45,
    modes: INDIVIDUAL_MODES,
  }),

  // 8. Pregnancy & Postpartum Care
  chartService("pregnancy", {
    id: "first-trimester-exercises",
    name: "1st Trimester Exercises",
    tagline: "Prenatal movement plan · 60 sessions over 3 months",
    price: 20000,
    duration: 45,
    modes: INDIVIDUAL_MODES,
  }),
  chartService("pregnancy", {
    id: "second-trimester-exercises",
    name: "2nd Trimester Exercises",
    tagline: "Prenatal movement plan · 60 sessions over 3 months",
    price: 20000,
    duration: 45,
    modes: INDIVIDUAL_MODES,
  }),
  chartService("pregnancy", {
    id: "third-trimester-exercises",
    name: "3rd Trimester Exercises",
    tagline: "Prenatal movement plan · 60 sessions over 3 months",
    price: 20000,
    duration: 45,
    modes: INDIVIDUAL_MODES,
  }),
  chartService("pregnancy", {
    id: "postpartum-exercises",
    name: "Postpartum Exercises",
    tagline: "Postnatal recovery plan · 60 sessions over 3 months",
    price: 20000,
    duration: 45,
    modes: INDIVIDUAL_MODES,
  }),
  chartService("pregnancy", {
    id: "pelvic-floor-strengthening",
    name: "Pelvic Floor Strengthening Exercises",
    tagline: "Guided pelvic floor plan · 60 sessions over 3 months",
    price: 20000,
    duration: 45,
    modes: INDIVIDUAL_MODES,
  }),

  // 9. Mental Disorders & Stress Management
  chartService("mental", {
    id: "anxiety-management",
    name: "Anxiety Management",
    tagline: "Mind-body care for anxiety · 20 sessions over 30 days",
    price: 20000,
    duration: 45,
    modes: INDIVIDUAL_MODES,
  }),
  chartService("mental", {
    id: "stress-management",
    name: "Stress Management",
    tagline: "Mind-body care for stress · 20 sessions over 30 days",
    price: 20000,
    duration: 45,
    modes: INDIVIDUAL_MODES,
  }),
  chartService("mental", {
    id: "insomnia-management",
    name: "Insomnia Management",
    tagline: "Mind-body care for sleep · 20 sessions over 30 days",
    price: 20000,
    duration: 45,
    modes: INDIVIDUAL_MODES,
  }),
  chartService("mental", {
    id: "depression-management",
    name: "Depression Management",
    tagline: "Mind-body care for low mood · 20 sessions over 30 days",
    price: 20000,
    duration: 45,
    modes: INDIVIDUAL_MODES,
  }),
  chartService("mental", {
    id: "migraine-management",
    name: "Migraine Management",
    tagline: "Mind-body care for migraine · 20 sessions over 30 days",
    price: 20000,
    duration: 45,
    modes: INDIVIDUAL_MODES,
  }),

  // 10. Miscellaneous & Specialized Therapies
  chartService("misc", {
    id: "sankh-prakshalana-kriya",
    name: "Sankh-Prakshalana Kriya",
    tagline: "Guided full digestive cleanse · 2-hour session",
    price: 5000,
    duration: 120,
    modes: INDIVIDUAL_MODES,
    emoji: "💧",
  }),
  chartService("misc", {
    id: "shirodhara",
    name: "Shirodhara (Oil-Based)",
    tagline: "Traditional oil therapy · 2-hour session",
    price: 5000,
    duration: 120,
    modes: INDIVIDUAL_MODES,
  }),
  chartService("misc", {
    id: "mud-therapy",
    name: "Mud Therapy",
    tagline: "Therapeutic mud application · 2-hour session",
    price: 5000,
    duration: 120,
    modes: INDIVIDUAL_MODES,
    emoji: "🪷",
  }),
  chartService("misc", {
    id: "custom-short-term-package",
    name: "Custom Short-Term Package",
    tagline: "Custom short-term plan · 10 sessions over 15 days",
    price: 6000,
    duration: 60,
    modes: INDIVIDUAL_MODES,
  }),
  chartService("misc", {
    id: "custom-monthly-package",
    name: "Custom Monthly Package",
    tagline: "Custom monthly plan · 20 sessions over 30 days",
    price: 10000,
    duration: 60,
    modes: INDIVIDUAL_MODES,
  }),
];

const BASE_SERVICES: Service[] = [
  {
    id: "home-massage",
    name: "Home Massage",
    category: "Massage",
    tagline: "Swedish & deep-tissue relaxation at your doorstep",
    emoji: "🌿",
    price: 899,
    duration: 60,
    modes: ["home"],
    image: "/images/services/home-massage.jpg",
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
    category: "Massage",
    tagline: "Targeted recovery for athletes & weekend warriors",
    emoji: "🏃",
    price: 1199,
    duration: 60,
    modes: ["home", "centre"],
    image: "/images/services/sports-massage.jpg",
    description:
      "Deep tissue, trigger-point and stretching work to speed up recovery after matches, training blocks and competitions. Delivered by sports-certified therapists.",
    includes: ["Trigger-point release", "Assisted stretching", "Pre / post-event protocols", "Recovery plan notes"],
    benefits: ["Faster muscle recovery", "Reduced soreness", "Injury-risk screening"],
    checklist: ["Calves & hamstrings", "Quads & hips", "Lower back", "Shoulders & arms", "Assisted stretching"],
  },
  {
    id: "physiotherapy",
    name: "Physiotherapy Session",
    category: "Rehab",
    tagline: "One-to-one physio at home, hospital or our centre",
    emoji: "🩺",
    price: 799,
    duration: 45,
    modes: ["home", "centre", "hospital"],
    image: "/images/services/physiotherapy.jpg",
    description:
      "Assessment, manual therapy and guided exercises from trained physiotherapists for back pain, joint stiffness, post-surgery mobility and sports injuries.",
    includes: ["Initial assessment", "Manual therapy", "Guided exercise plan", "Progress notes shared with you"],
    benefits: ["Pain relief", "Better mobility", "Safer return to activity"],
    checklist: ["Assessment done", "Manual therapy", "Exercise programme", "Home-care advice given", "Pain score recorded"],
  },
  {
    id: "rehab-program",
    name: "Rehabilitation Program",
    category: "Rehab",
    tagline: "4-week structured recovery · 12 sessions",
    emoji: "💪",
    price: 4999,
    duration: 60,
    modes: ["home", "centre"],
    image: "/images/services/rehab-program.jpg",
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
    category: "Fitness",
    tagline: "Cricket, football, athletics & fitness coaching",
    emoji: "🏏",
    price: 599,
    duration: 60,
    modes: ["home", "centre"],
    image: "/images/services/sports-training.jpg",
    description:
      "One-on-one coaching with a certified trainer — skills, conditioning and fitness plans designed for your sport and your goals. Kids, teens and adults welcome.",
    includes: ["Skill & drill coaching", "Fitness assessment", "Personal plan", "Progress tracking"],
    benefits: ["Skill improvement", "Better stamina", "Injury prevention"],
    checklist: ["Warm-up", "Skill drills", "Conditioning", "Cool-down", "Plan updated"],
  },
  {
    id: "strength-conditioning",
    name: "Strength & Conditioning",
    category: "Fitness",
    tagline: "Build strength with a trainer who comes to you",
    emoji: "🏋️",
    price: 699,
    duration: 60,
    modes: ["home", "centre"],
    image: "/images/services/strength-conditioning.jpg",
    description:
      "Progressive strength programmes using minimal equipment — we bring bands, dumbbells and mats to your home, or train at our Rourkela centre.",
    includes: ["Programme design", "Equipment provided", "Form correction", "Monthly body check"],
    benefits: ["Lean muscle & strength", "Posture improvement", "Sustainable habits"],
    checklist: ["Warm-up", "Main lifts", "Accessory work", "Mobility", "Next-session plan"],
  },
  {
    id: "steam-sauna",
    name: "Steam & Sauna",
    category: "Therapy",
    tagline: "Detox, relax & recover at our Rourkela centre",
    emoji: "♨️",
    price: 499,
    duration: 30,
    modes: ["centre"],
    image: "/images/services/steam-sauna.jpg",
    description:
      "Private steam and sauna cabins at the JK centre. Perfect post-workout or as a relaxing add-on to a massage session. Towels and refreshments included.",
    includes: ["Private cabin", "Towels & amenities", "Herbal tea", "Attendant on call"],
    benefits: ["Muscle relaxation", "Skin cleansing", "Stress relief"],
    checklist: ["Cabin prepared", "Safety briefing", "Session monitored", "Hydration provided"],
  },
  {
    id: "hospital-care",
    name: "Hospital & Elder-Care Visit",
    category: "Rehab",
    tagline: "Gentle therapy for patients & seniors, wherever they are",
    emoji: "🏥",
    price: 999,
    duration: 60,
    modes: ["hospital", "home"],
    image: "/images/services/hospital-care.jpg",
    description:
      "Trained therapists visit hospitals, nursing homes or family homes for gentle mobility work, bed-side physiotherapy and relaxation therapy for elders.",
    includes: ["Gentle mobility therapy", "Bed-side physiotherapy", "Caregiver guidance", "Report to family"],
    benefits: ["Maintains mobility", "Comfort & dignity", "Peace of mind for family"],
    checklist: ["Vitals noted", "Mobility therapy", "Comfort therapy", "Caregiver briefed", "Report shared"],
  },
];

export const SERVICES: Service[] = [...BASE_SERVICES, ...CHART_SERVICES];
export { CHART_SERVICES, CHART_GROUPS };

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
  { id: "t1", name: "Arun Kumar", gender: "m", role: "Sports Massage Therapist", specialties: ["Sports massage", "Deep tissue"], services: ["home-massage", "sports-massage", "steam-sauna", "ayurvedic-massage", "acupressure-massage", "sports-massage-oil-dry", "marma-point-massage", "flexi-stretching-massage", "steam-bath-therapy", "spine-jet-massage", "kati-snan", "shirodhara", "mud-therapy"], exp: 6, rating: 4.9, reviews: 214, languages: ["English", "Hindi", "Odia"], area: "Sector 5", phone: "+91 98765 43201", jobsDone: 412, color: "#648761", bio: "Certified sports massage therapist, ex state-level athlete trainer." },
  { id: "t2", name: "Priya Das", gender: "f", role: "Physiotherapist (BPT)", specialties: ["Back pain", "Post-surgery rehab"], services: ["physiotherapy", "rehab-program", "hospital-care", "post-orthopedic-surgery-rehab", "neuro-rehabilitation", "frozen-shoulder-rehab", "arthritis-management", "spinal-rehabilitation", "post-general-surgery-rehab", "first-trimester-exercises", "second-trimester-exercises", "third-trimester-exercises", "postpartum-exercises", "pelvic-floor-strengthening", "diabetes-management-1-month", "diabetes-management-3-months", "thyroid-management-1-month", "thyroid-management-3-months", "other-endocrine-conditions-1-month", "other-endocrine-conditions-3-months"], exp: 8, rating: 4.9, reviews: 189, languages: ["English", "Odia"], area: "Civil Township", phone: "+91 98765 43202", jobsDone: 366, color: "#c97b5a", bio: "BPT with 8 years in orthopaedic and neuro rehabilitation." },
  { id: "t3", name: "Rakesh Nayak", gender: "m", role: "Sports Trainer", specialties: ["Cricket", "Athletics"], services: ["sports-training", "strength-conditioning", "sports-massage", "group-yoga-1-month", "group-yoga-3-months", "personalised-trainers-15-days", "personalised-trainers-1-month", "personalised-trainers-3-months", "sports-massage-oil-dry", "custom-short-term-package", "custom-monthly-package"], exp: 7, rating: 4.7, reviews: 143, languages: ["Hindi", "Odia"], area: "Udit Nagar", phone: "+91 98765 43203", jobsDone: 298, color: "#4e6c4d", bio: "NIS-certified coach, trains school and district level players." },
  { id: "t4", name: "Sunita Mohanty", gender: "f", role: "Wellness Therapist", specialties: ["Swedish massage", "Aromatherapy"], services: ["home-massage", "steam-sauna", "group-yoga-1-month", "group-yoga-3-months", "personalised-trainers-15-days", "personalised-trainers-1-month", "personalised-trainers-3-months", "ayurvedic-massage", "acupressure-massage", "sports-massage-oil-dry", "marma-point-massage", "flexi-stretching-massage", "neti-jal-sutra", "nauli", "dhauti", "basti", "trataka", "kunjal", "steam-bath-therapy", "spine-jet-massage", "kati-snan", "anxiety-management", "stress-management", "insomnia-management", "depression-management", "migraine-management", "sankh-prakshalana-kriya", "shirodhara", "mud-therapy"], exp: 5, rating: 4.8, reviews: 176, languages: ["English", "Hindi", "Odia"], area: "Sector 7", phone: "+91 98765 43204", jobsDone: 331, color: "#a6788f", bio: "Spa-trained therapist specialising in relaxation and women's wellness." },
  { id: "t5", name: "Deepak Sahu", gender: "m", role: "Strength Coach", specialties: ["Strength", "Weight management"], services: ["strength-conditioning", "sports-training", "diabetes-linked-weight-program-1-month", "diabetes-linked-weight-program-3-months", "thyroid-linked-weight-program-1-month", "thyroid-linked-weight-program-3-months", "personalised-trainers-15-days", "personalised-trainers-1-month", "personalised-trainers-3-months", "custom-short-term-package", "custom-monthly-package"], exp: 4, rating: 4.6, reviews: 98, languages: ["Hindi", "Odia"], area: "Chhend Colony", phone: "+91 98765 43205", jobsDone: 187, color: "#6c7ea8", bio: "Certified strength & conditioning coach focused on beginner-friendly programmes." },
  { id: "t6", name: "Manoj Panda", gender: "m", role: "Physiotherapist (MPT)", specialties: ["Sports injuries", "Joint pain"], services: ["physiotherapy", "rehab-program", "sports-massage", "post-orthopedic-surgery-rehab", "neuro-rehabilitation", "frozen-shoulder-rehab", "arthritis-management", "spinal-rehabilitation", "post-general-surgery-rehab", "sports-massage-oil-dry", "flexi-stretching-massage", "spine-jet-massage", "kati-snan", "pelvic-floor-strengthening"], exp: 9, rating: 4.8, reviews: 207, languages: ["English", "Odia"], area: "Basanti Colony", phone: "+91 98765 43206", jobsDone: 401, color: "#8a7a4e", bio: "MPT (Sports) — worked with district football and hockey teams." },
  { id: "t7", name: "Ritu Behera", gender: "f", role: "Elder-Care Therapist", specialties: ["Elder care", "Bed-side physio"], services: ["hospital-care", "physiotherapy", "home-massage", "post-orthopedic-surgery-rehab", "neuro-rehabilitation", "frozen-shoulder-rehab", "arthritis-management", "spinal-rehabilitation", "post-general-surgery-rehab", "ayurvedic-massage", "acupressure-massage", "steam-bath-therapy", "spine-jet-massage", "kati-snan"], exp: 6, rating: 4.9, reviews: 121, languages: ["English", "Hindi", "Odia"], area: "Koel Nagar", phone: "+91 98765 43207", jobsDone: 244, color: "#b0725e", bio: "Compassionate caregiver therapist, trained in geriatric rehabilitation." },
  { id: "t8", name: "Sourav Mishra", gender: "m", role: "Athletics Coach", specialties: ["Running", "Football"], services: ["sports-training", "strength-conditioning", "group-yoga-1-month", "group-yoga-3-months", "personalised-trainers-15-days", "personalised-trainers-1-month", "personalised-trainers-3-months", "diabetes-linked-weight-program-1-month", "diabetes-linked-weight-program-3-months", "thyroid-linked-weight-program-1-month", "thyroid-linked-weight-program-3-months", "custom-short-term-package", "custom-monthly-package"], exp: 5, rating: 4.7, reviews: 86, languages: ["Hindi", "English"], area: "Fertilizer Township", phone: "+91 98765 43208", jobsDone: 156, color: "#5f8f8a", bio: "Former district-level footballer turned fitness coach." },
  { id: "t9", name: "Anita Kerketta", gender: "f", role: "Massage Therapist", specialties: ["Deep tissue", "Prenatal care"], services: ["home-massage", "steam-sauna", "hospital-care", "ayurvedic-massage", "acupressure-massage", "sports-massage-oil-dry", "marma-point-massage", "flexi-stretching-massage", "steam-bath-therapy", "spine-jet-massage", "kati-snan", "shirodhara", "mud-therapy", "first-trimester-exercises", "second-trimester-exercises", "third-trimester-exercises", "postpartum-exercises", "pelvic-floor-strengthening"], exp: 7, rating: 4.8, reviews: 133, languages: ["Hindi", "Odia"], area: "Panposh", phone: "+91 98765 43209", jobsDone: 276, offDuty: true, color: "#9a6b9a", bio: "Experienced therapist known for gentle, effective deep-tissue work." },
  { id: "t10", name: "Bikash Oram", gender: "m", role: "Rehab Assistant", specialties: ["Mobility", "Stretching"], services: ["rehab-program", "physiotherapy", "sports-massage", "post-orthopedic-surgery-rehab", "neuro-rehabilitation", "frozen-shoulder-rehab", "arthritis-management", "spinal-rehabilitation", "post-general-surgery-rehab", "flexi-stretching-massage", "spine-jet-massage", "kati-snan", "first-trimester-exercises", "second-trimester-exercises", "third-trimester-exercises", "postpartum-exercises", "pelvic-floor-strengthening"], exp: 3, rating: 4.5, reviews: 54, languages: ["Hindi", "Odia"], area: "Bisra Road", phone: "+91 98765 43210", jobsDone: 98, color: "#7a8f5e", bio: "Rehab assistant supporting multi-week recovery programmes." },
];

/** Bookable Rourkela localities — mirror CANONICAL_AREAS (lib/validation). */
export const AREAS = [
  "Sector 5", "Civil Township", "Chhend Colony", "Koel Nagar", "Udit Nagar", "Bondamunda",
  "Basanti Colony", "Vedvyas", "Kalunga", "Raghunathpali", "Panposh", "Bisra Road",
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
    venue: "Biju Patnaik Stadium, Rourkela", max: 100, base: 54, image: "/images/section-banners/yoga-fitness.jpg",
    description: "A one-day multi-station fitness challenge — strength, stamina and agility. Individual and team categories, medals for top three and certificates for every finisher.",
    categories: ["Men (18–35)", "Women (18–35)", "Masters (35+)", "Team of 3"],
    highlights: ["Digital certificate for all", "Free recovery massage booth", "Medals & trophies", "T-shirt included"],
    earlyBird: "Early-bird ₹249 till 5 Dec",
  },
  {
    id: "e2", name: "Rourkela 5K Wellness Run", type: "Fitness Run", fee: 199, date: "2027-01-10", deadline: "2027-01-05",
    venue: "Hockey Stadium Loop, Rourkela", max: 300, base: 118, image: "/images/section-banners/yoga-fitness-2.jpg",
    description: "A friendly 5K community run for all fitness levels with timed results, post-run stretch zone and a JK physiotherapist on-site.",
    categories: ["5K Run", "5K Walk", "Kids 1.5K"],
    highlights: ["Timing chip", "Hydration points", "Finisher medal", "On-site physio"],
  },
  {
    id: "e3", name: "Sports Injury Prevention Workshop", type: "Workshop", fee: 499, date: "2026-12-19", deadline: "2026-12-16",
    venue: "JK Centre, Rourkela", max: 40, base: 29, image: "/images/section-banners/medical-rehab.jpg",
    description: "A hands-on workshop for athletes, parents and coaches — warm-up science, taping basics, early injury signs and return-to-play guidance with our physiotherapists.",
    categories: ["Athlete", "Coach", "Parent"],
    highlights: ["Hands-on practice", "Take-home guide", "Certificate", "Q&A with physios"],
  },
  {
    id: "e4", name: "Back-Pain Rehab Workshop", type: "Workshop", fee: 349, date: "2026-12-13", deadline: "2026-12-10",
    venue: "JK Centre, Rourkela", max: 30, base: 12, image: "/images/section-banners/hydro-therapy.jpg",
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
  { id: "b1", title: "5 recovery habits every weekend athlete should follow", tag: "Recovery", date: "18 Nov 2026", excerpt: "From sleep to stretching and when to book a sports massage — a physio-approved checklist.", image: "/images/services/sports-massage.jpg" },
  { id: "b2", title: "JK Home Fitcare opens steam & sauna at Rourkela centre", tag: "News", date: "10 Nov 2026", excerpt: "Private cabins now open from 9 AM. Book as a standalone session or add to a massage.", image: "/images/services/steam-sauna.jpg" },
  { id: "b3", title: "Back pain at your desk? Try this 10-minute routine", tag: "Physio tips", date: "02 Nov 2026", excerpt: "Three simple mobility drills our physiotherapists recommend to office-goers.", image: "/images/services/physiotherapy.jpg" },
];

export const GALLERY = [
  "/images/services/home-massage.jpg", "/images/services/sports-massage.jpg", "/images/services/physiotherapy.jpg", "/images/services/rehab-program.jpg",
  "/images/services/sports-training.jpg", "/images/services/strength-conditioning.jpg", "/images/services/steam-sauna.jpg", "/images/services/hospital-care.jpg",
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
  tagline: "fitness and wellness at your doorstep",
  city: "Rourkela, Odisha",
  phone: "+91 97764 14450",
  email: "hello@jkhomefitcare.in",
  address: "shop no 62, GOPABANDHU PALLI, Office, railway station Road, near electry office, Timber Colony, Raurkela, Odisha 769001",
  coords: "22.2312786,84.866736",
  hours: "9 AM – 9 PM",
  instagram: "https://www.instagram.com/jkhomefitcare/",
  facebook: "https://www.facebook.com/profile.php?id=61597744285031",
};
