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
    viewJob: "View job", claimJob: "Claim this job", markDone: "Mark done", done: "Done",
    logError: "Log error", formErrors: "Form errors", workoutRoutine: "Workout routine",
    sessionPlan: "Session plan", completeSession: "End Session", serviceChecklist: "Service Checklist",
    addPhoto: "Add Photo", previewTitle: "New job request",
    arrivalVerification: "Arrival Verification", sessionInProgress: "Session in Progress", inProgress: "In progress",
    completeReport: "Complete & Report", paymentCollection: "Payment Collection",
    trainerApp: "Trainer App", refresh: "Refresh", browseJobs: "Browse available jobs",
    allJobs: "All assigned jobs", availabilityNote: "When you are available, the owner can assign you new jobs.",
    noTrainerSelected: "No trainer profile selected", noTrainerSub: "Your bookings will appear here once your trainer profile is linked. Refresh after the owner links your account.",
    expressInterest: "I'm available", waitingForAdmin: "Waiting for admin", interested: "Interest sent",
    interestSent: "Availability sent — waiting for admin to assign you.",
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
    viewJob: "କାମ ଦେଖନ୍ତୁ", claimJob: "ଏଇ କାମ ନିଅନ୍ତୁ", markDone: "ହେଲା ଚିହ୍ନନ୍ତୁ", done: "ହେଲା",
    logError: "ଭୁଲ ଲେଖନ୍ତୁ", formErrors: "ଫର୍ମ ଭୁଲ", workoutRoutine: "ୱାର୍କଆଉଟ୍ ରୁଟିନ୍",
    sessionPlan: "ସେସନ୍ ପ୍ଲାନ୍", completeSession: "ସେସନ୍ ଶେଷ କରନ୍ତୁ", serviceChecklist: "ସେବା ଚେକଲିଷ୍ଟ",
    addPhoto: "ଫଟୋ ଯୋଡନ୍ତୁ", previewTitle: "ନୂଆ କାମ ଅନୁରୋଧ",
    arrivalVerification: "ପହଞ୍ଚିବା ଯାଞ୍ଚ", sessionInProgress: "ସେସନ୍ ଚାଲିଛି", inProgress: "ଚାଲିଛି",
    completeReport: "ଶେଷ ଓ ରିପୋର୍ଟ", paymentCollection: "ପେମେଣ୍ଟ ସଂଗ୍ରହ",
    trainerApp: "ଟ୍ରେନର୍ ଆପ୍", refresh: "ରିଫ୍ରେସ୍", browseJobs: "ଉପଲବ୍ଧ କାମ ଦେଖନ୍ତୁ",
    allJobs: "ସମସ୍ତ ଦିଆଯାଇଥିବା କାମ", availabilityNote: "ଆପଣ ଉପଲବ୍ଧ ଥିଲେ ମାଲିକ ଆପଣଙ୍କୁ ନୂଆ କାମ ଦେଈପାରିବେ।",
    noTrainerSelected: "କୌଣସି ଟ୍ରେନର୍ ପ୍ରୋଫାଇଲ୍ ବାଛାଯାଇନାହିଁ", noTrainerSub: "ଆପଣଙ୍କ ଟ୍ରେନର୍ ପ୍ରୋଫାଇଲ୍ ଲିଙ୍କ୍ ହେଲେ ବୁକିଂ ଏଠାରେ ଦେଖାଯିବ। ମାଲିକ ଲିଙ୍କ୍ କରିବା ପରେ ରିଫ୍ରେସ୍ କରନ୍ତୁ।",
    expressInterest: "ମୁଁ ଉପଲବ୍ଧ", waitingForAdmin: "ଆଡମିନ୍ ପାଇଁ ଅପେକ୍ଷା", interested: "ଆଗ୍ରହ ପଠାଯାଇଛି",
    interestSent: "ଉପଲବ୍ଧତା ପଠାଯାଇଛି — ଆଡମିନ୍ ଆପଣଙ୍କୁ ଦାୟିତ୍ୱ ଦେବାକୁ ଅପେକ୍ଷା।",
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
    viewJob: "काम देखें", claimJob: "यह काम लें", markDone: "हो गया करें", done: "हो गया",
    logError: "गलती लिखें", formErrors: "फॉर्म गलतियाँ", workoutRoutine: "वर्कआउट रूटीन",
    sessionPlan: "सेशन प्लान", completeSession: "सेशन पूरा करें", serviceChecklist: "सेवा चेकलिस्ट",
    addPhoto: "फोटो जोड़ें", previewTitle: "नया काम अनुरोध",
    arrivalVerification: "आगमन सत्यापन", sessionInProgress: "सेशन प्रगति पर", inProgress: "प्रगति पर",
    completeReport: "पूर्ण करें और रिपोर्ट", paymentCollection: "भुगतान संग्रह",
    trainerApp: "ट्रेनर ऐप", refresh: "रीफ़्रेश", browseJobs: "उपलब्ध काम देखें",
    allJobs: "सभी सौंपे गए काम", availabilityNote: "जब आप उपलब्ध होंगे, मालिक आपको नए काम सौंप सकेंगे।",
    noTrainerSelected: "कोई ट्रेनर प्रोफ़ाइल चयनित नहीं है", noTrainerSub: "आपकी ट्रेनर प्रोफ़ाइल लिंक होते ही आपकी बुकिंग यहाँ दिखेगी। मालिक के लिंक करने के बाद रीफ़्रेश करें।",
    expressInterest: "मैं उपलब्ध हूँ", waitingForAdmin: "एडमिन की प्रतीक्षा", interested: "रुचि भेजी गई",
    interestSent: "उपलब्धता भेजी गई — एडमिन के आपको काम सौंपने की प्रतीक्षा है।",
  },
};

type Ctx = { lang: TrainerLang; setLang: (l: TrainerLang) => void; t: (k: string) => string };
const TrainerLangCtx = createContext<Ctx>({ lang: "en", setLang: () => {}, t: (k) => DICT.en[k] ?? k });

export function useTrainerLang(): Ctx {
  return useContext(TrainerLangCtx);
}

export function TrainerLangProvider({ children }: { children: ReactNode }) {
  // Language is session state only — production localStorage is restricted
  // to jk-customer-phone / jk-visitor-id.
  const [lang, setLangState] = useState<TrainerLang>("en");
  const setLang = (l: TrainerLang) => setLangState(l);
  const t = (k: string) => DICT[lang][k] ?? DICT.en[k] ?? k;
  return <TrainerLangCtx.Provider value={{ lang, setLang, t }}>{children}</TrainerLangCtx.Provider>;
}
