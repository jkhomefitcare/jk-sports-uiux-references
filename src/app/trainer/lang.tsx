"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

export type TrainerLang = "en" | "od" | "hi";

const DICT: Record<TrainerLang, Record<string, string>> = {
  en: {
    today: "Today", jobs: "Jobs", earnings: "Earnings", profile: "Profile",
    available: "Available", offline: "Offline", edit: "Edit", signOut: "Sign Out",
    loading: "Loading…", retry: "Retry", noJobsYet: "No jobs yet",
    noJobsSub: "When the owner assigns a booking, it appears here instantly.",
    upcomingToday: "Upcoming Today", comingUp: "Coming up", nextVisit: "NEXT VISIT",
    arrivedOtp: "Arrived — Enter OTP", continueJob: "Continue job",
    navigate: "Navigate", call: "Call", acceptJob: "Accept Job",
    availableToClaim: "Available to Claim", assigned: "Assigned", completed: "Completed",
    completedVisits: "Completed Visits", thisWeek: "This Week", thisMonth: "This Month",
    assignedSectors: "Assigned Rourkela Sectors", workingHours: "Working Hours & Availability",
    profileStrength: "Profile strength", noJobsHere: "No jobs here", tryAnother: "Try another filter.",
  },
  od: {
    today: "ଆଜି", jobs: "କାମ", earnings: "ରୋଜଗାର", profile: "ପ୍ରୋଫାଇଲ",
    available: "ଉପଲବ୍ଧ", offline: "ଅଫଲାଇନ୍", edit: "ସଂପାଦନ", signOut: "ବାହାରନ୍ତୁ",
    loading: "ଲୋଡ୍ ହେଉଛି…", retry: "ପୁଣି ଚେଷ୍ଟା", noJobsYet: "ଏପର୍ଯ୍ୟନ୍ତ କୌଣସି କାମ ନାହିଁ",
    noJobsSub: "ମାଲିକ ବୁକିଂ ଦେଲେ ଏଠାରେ ତୁରନ୍ତ ଦେଖାଯିବ।",
    upcomingToday: "ଆଜିର ଆଗାମି କାମ", comingUp: "ଆଗାମି କାମ", nextVisit: "ପରବର୍ତ୍ତୀ ଭେଟଘାଟ",
    arrivedOtp: "ପହଞ୍ଚିଲି — OTP ଦିଅନ୍ତୁ", continueJob: "କାମ ଜାରି ରଖନ୍ତୁ",
    navigate: "ରାସ୍ତା ଦେଖନ୍ତୁ", call: "କଲ୍ କରନ୍ତୁ", acceptJob: "କାମ ନିଅନ୍ତୁ",
    availableToClaim: "ନେବା ପାଇଁ ଉପଲବ୍ଧ", assigned: "ଦିଆଯାଇଛି", completed: "ସମ୍ପୂର୍ଣ୍ଣ",
    completedVisits: "ସମ୍ପୂର୍ଣ୍ଣ ଭେଟଘାଟ", thisWeek: "ଏଇ ସପ୍ତାହ", thisMonth: "ଏଇ ମାସ",
    assignedSectors: "ନିର୍ଦ୍ଧାରିତ ରାଉରକେଲା ସେକ୍ଟର", workingHours: "କାର୍ଯ୍ୟ ସମୟ ଓ ଉପଲବ୍ଧତା",
    profileStrength: "ପ୍ରୋଫାଇଲ ଶକ୍ତି", noJobsHere: "ଏଠାରେ କୌଣସି କାମ ନାହିଁ", tryAnother: "ଅନ୍ୟ ଫିଲ୍ଟର ଦେଖନ୍ତୁ।",
  },
  hi: {
    today: "आज", jobs: "काम", earnings: "कमाई", profile: "प्रोफ़ाइल",
    available: "उपलब्ध", offline: "ऑफ़लाइन", edit: "संपादित करें", signOut: "साइन आउट",
    loading: "लोड हो रहा है…", retry: "पुनः प्रयास करें", noJobsYet: "अभी कोई काम नहीं है",
    noJobsSub: "मालिक बुकिंग सौंपते ही यहाँ तुरंत दिखेगी।",
    upcomingToday: "आज के आगामी काम", comingUp: "आने वाले काम", nextVisit: "अगली मुलाकात",
    arrivedOtp: "पहुँच गया — OTP डालें", continueJob: "काम जारी रखें",
    navigate: "रास्ता देखें", call: "कॉल करें", acceptJob: "काम लें",
    availableToClaim: "लेने के लिए उपलब्ध", assigned: "सौंपा गया", completed: "पूर्ण",
    completedVisits: "पूरी मुलाकातें", thisWeek: "इस सप्ताह", thisMonth: "इस माह",
    assignedSectors: "निर्धारित राउरकेला सेक्टर", workingHours: "कार्य समय और उपलब्धता",
    profileStrength: "प्रोफ़ाइल मजबूती", noJobsHere: "यहाँ कोई काम नहीं है", tryAnother: "कोई और फ़िल्टर आज़माएँ।",
  },
};

type Ctx = { lang: TrainerLang; setLang: (l: TrainerLang) => void; t: (k: string) => string };
const TrainerLangCtx = createContext<Ctx>({ lang: "en", setLang: () => {}, t: (k) => DICT.en[k] ?? k });

export function useTrainerLang(): Ctx {
  return useContext(TrainerLangCtx);
}

export function TrainerLangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<TrainerLang>(() => {
    if (typeof window === "undefined") return "en";
    const saved = window.localStorage.getItem("jk-trainer-lang");
    return saved === "od" || saved === "hi" ? saved : "en";
  });
  const setLang = (l: TrainerLang) => {
    setLangState(l);
    try { window.localStorage.setItem("jk-trainer-lang", l); } catch { /* private mode */ }
  };
  const t = (k: string) => DICT[lang][k] ?? DICT.en[k] ?? k;
  return <TrainerLangCtx.Provider value={{ lang, setLang, t }}>{children}</TrainerLangCtx.Provider>;
}
