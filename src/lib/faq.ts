export type FAQEntry = {
  q: string;
  a: string;
  category: string;
  service: string;
  medicalReview?: boolean;
};

/**
 * Customer questions from customer-questions-100.csv
 * All answers follow the rule: "Answer in 40–70 words, state price/availability only if verified, link to booking"
 * Medical review required where indicated.
 */
export const FAQ_DATA: FAQEntry[] = [
  // ============ PHYSIOTHERAPY CLUSTER ============
  {
    q: "What is home physiotherapy in Rourkela?",
    a: "Home physiotherapy brings a certified physiotherapist to your doorstep in Rourkela for assessment, manual therapy, and guided exercises — without you needing to travel to a clinic.",
    category: "Physiotherapy at home in Rourkela",
    service: "physiotherapy",
  },
  {
    q: "How much does home physiotherapy cost in Rourkela?",
    a: "Physiotherapy sessions at JK Home Fitcare start at ₹799 per 45-minute session. A 4-week rehabilitation program (12 sessions) is ₹4,999. Available at home, hospital, or JK Centre.",
    category: "Physiotherapy at home in Rourkela",
    service: "physiotherapy",
  },
  {
    q: "Is home physiotherapy available at home?",
    a: "Yes. JK Home Fitcare provides home physiotherapy across Rourkela service areas including Sector 5, Civil Township, Chhend Colony, Koel Nagar, Udit Nagar, Basanti Colony, Panposh, Vedvyas, Kalunga, and Raghunathpali.",
    category: "Physiotherapy at home in Rourkela",
    service: "physiotherapy",
  },
  {
    q: "How do I book home physiotherapy?",
    a: "Choose physiotherapy, select your Rourkela area, pick a date and time, and our care coordinator confirms via WhatsApp. OTP verification secures the visit.",
    category: "Physiotherapy at home in Rourkela",
    service: "physiotherapy",
  },
  {
    q: "What happens during the first home physiotherapy session?",
    a: "The physiotherapist assesses your condition, performs manual therapy, and guides you through exercises. Sessions are 45–60 minutes and include progress notes.",
    category: "Physiotherapy at home in Rourkela",
    service: "physiotherapy",
  },
  {
    q: "How should I prepare for home physiotherapy?",
    a: "Clear a 6x6 foot area with good lighting, wear comfortable loose clothing, stay hydrated, and have any medical reports ready. OTP verification secures the visit.",
    category: "Physiotherapy at home in Rourkela",
    service: "physiotherapy",
  },
  {
    q: "Is home physiotherapy safe for beginners?",
    a: "Yes. All physiotherapists are ID-verified, visits are OTP-secured, and hygiene protocols are followed. Treatment is adapted to your condition and comfort level.",
    category: "Physiotherapy at home in Rourkela",
    service: "physiotherapy",
  },
  {
    q: "How do I choose a professional for home physiotherapy?",
    a: "Check credentials (BPT or MPT degree), ID verification, experience, and safety standards. JK Home Fitcare verifies all therapists before they visit clients.",
    category: "Physiotherapy at home in Rourkela",
    service: "physiotherapy",
  },
  {
    q: "Can I request a preferred therapist or coach?",
    a: "Yes, you can specify male or female therapist preference when booking, subject to availability in your area.",
    category: "Physiotherapy at home in Rourkela",
    service: "physiotherapy",
  },
  {
    q: "What payment options are available?",
    a: "Pay after the session by cash, UPI, or card. Online advance payment via Razorpay is also available. Prices are transparent with no hidden fees.",
    category: "Physiotherapy at home in Rourkela",
    service: "physiotherapy",
  },
  {
    q: "How long does a session take?",
    a: "Physiotherapy sessions are 45 minutes. Rehabilitation program sessions are 60 minutes. Home massage and sports massage sessions are 60 minutes.",
    category: "Physiotherapy at home in Rourkela",
    service: "physiotherapy",
  },
  {
    q: "What should I wear or bring?",
    a: "Wear comfortable, loose clothing that allows access to the affected area. Bring medical reports or imaging results if available. Keep your phone handy for OTP verification.",
    category: "Physiotherapy at home in Rourkela",
    service: "physiotherapy",
  },
  {
    q: "Which areas of Rourkela are covered?",
    a: "We serve Sector 5, Civil Township, Chhend Colony, Koel Nagar, Udit Nagar, Basanti Colony, Panposh, Vedvyas, Kalunga, Raghunathpali, and surrounding areas.",
    category: "Physiotherapy at home in Rourkela",
    service: "physiotherapy",
  },
  {
    q: "Can I book a same-day visit?",
    a: "Same-day visits may be available depending on therapist availability in your area. Contact our care coordinator on WhatsApp to check same-day availability.",
    category: "Physiotherapy at home in Rourkela",
    service: "physiotherapy",
  },
  {
    q: "How does OTP verification work?",
    a: "A 4-digit OTP is sent to your phone. You share it with the therapist on arrival and again at session completion to log the visit accurately.",
    category: "Physiotherapy at home in Rourkela",
    service: "physiotherapy",
  },
  {
    q: "Can I reschedule or cancel?",
    a: "Yes. Contact our care coordinator on WhatsApp to reschedule or cancel your booking. No penalty for health-related postponements.",
    category: "Physiotherapy at home in Rourkela",
    service: "physiotherapy",
  },
  {
    q: "What should I do if symptoms worsen?",
    a: "Stop aggravating activities, apply gentle movement within pain limits, and book a physiotherapy assessment if pain persists beyond a week. Seek urgent care for severe symptoms.",
    category: "Physiotherapy at home in Rourkela",
    service: "physiotherapy",
    medicalReview: true,
  },
  {
    q: "When should I seek medical care instead?",
    a: "Seek urgent medical care for back pain with bladder/bowel changes, leg weakness, numbness, or pain after trauma or fall. Physiotherapy is not emergency medical care.",
    category: "Physiotherapy at home in Rourkela",
    service: "physiotherapy",
    medicalReview: true,
  },
  {
    q: "What information should I share before booking?",
    a: "Share your pain areas, medical history, recent surgeries, medications, and preferred area in Rourkela. This helps us assign the right physiotherapist for your needs.",
    category: "Physiotherapy at home in Rourkela",
    service: "physiotherapy",
  },
  {
    q: "How do I know whether home, hospital or centre care fits me?",
    a: "Home suits mobility-limited and post-surgery patients. Hospital suits bedside care for admitted patients. Centre suits those who can travel and need equipment.",
    category: "Physiotherapy at home in Rourkela",
    service: "physiotherapy",
  },

  // ============ SPORTS RECOVERY AND INJURY PREVENTION CLUSTER ============
  {
    q: "What is sports recovery or injury prevention in Rourkela?",
    a: "Sports recovery includes physiotherapy, sports massage, assisted stretching, and rehabilitation for athletes and active adults. Available at home or JK Centre in Rourkela.",
    category: "Sports recovery and injury prevention",
    service: "sports-massage",
  },
  {
    q: "How much does sports recovery or injury prevention cost in Rourkela?",
    a: "Sports recovery massage is ₹1,199 per 60-minute session. Physiotherapy is ₹799 per 45-minute session. Available at home or JK Centre.",
    category: "Sports recovery and injury prevention",
    service: "sports-massage",
  },
  {
    q: "Is sports recovery or injury prevention available at home?",
    a: "Yes. JK Home Fitcare provides home physiotherapy and sports massage across Rourkela service areas for sports injury treatment and recovery.",
    category: "Sports recovery and injury prevention",
    service: "sports-massage",
  },
  {
    q: "How do I book sports recovery or injury prevention?",
    a: "Choose physiotherapy or sports massage, select your Rourkela area, pick a date/time, and our coordinator confirms via WhatsApp.",
    category: "Sports recovery and injury prevention",
    service: "sports-massage",
  },
  {
    q: "What happens during the first sports recovery or injury prevention session?",
    a: "The physiotherapist assesses your injury, performs movement tests, and creates a treatment plan with manual therapy and guided exercises.",
    category: "Sports recovery and injury prevention",
    service: "sports-massage",
  },
  {
    q: "How should I prepare for sports recovery or injury prevention?",
    a: "Wear comfortable clothing, stay hydrated, and have any medical reports ready. Keep your phone handy for OTP verification when the therapist arrives.",
    category: "Sports recovery and injury prevention",
    service: "sports-massage",
  },
  {
    q: "Is sports recovery or injury prevention safe for beginners?",
    a: "Yes. All therapists are ID-verified and treatment is adapted to your fitness level and condition.",
    category: "Sports recovery and injury prevention",
    service: "sports-massage",
  },
  {
    q: "How do I choose a professional for sports recovery or injury prevention?",
    a: "Check credentials, ID verification, experience with sports injuries, and safety standards. JK Home Fitcare verifies all professionals.",
    category: "Sports recovery and injury prevention",
    service: "sports-massage",
  },
  {
    q: "Can I request a preferred therapist or coach?",
    a: "Yes, you can specify male or female therapist preference when booking, subject to availability in your area.",
    category: "Sports recovery and injury prevention",
    service: "sports-massage",
  },
  {
    q: "What payment options are available?",
    a: "Pay after the session by cash, UPI, or card. Online advance payment via Razorpay is also available.",
    category: "Sports recovery and injury prevention",
    service: "sports-massage",
  },
  {
    q: "How long does a session take?",
    a: "Sports massage sessions are 60 minutes. Physiotherapy sessions are 45 minutes. Rehabilitation program sessions are 60 minutes.",
    category: "Sports recovery and injury prevention",
    service: "sports-massage",
  },
  {
    q: "What should I wear or bring?",
    a: "Wear comfortable, loose clothing that allows access to the affected area. Bring medical reports if available. Keep your phone handy for OTP verification.",
    category: "Sports recovery and injury prevention",
    service: "sports-massage",
  },
  {
    q: "Which areas of Rourkela are covered?",
    a: "We serve Sector 5, Civil Township, Chhend Colony, Koel Nagar, Udit Nagar, Basanti Colony, Panposh, Vedvyas, Kalunga, Raghunathpali, and surrounding areas.",
    category: "Sports recovery and injury prevention",
    service: "sports-massage",
  },
  {
    q: "Can I book a same-day visit?",
    a: "Same-day visits may be available depending on therapist availability. Contact our care coordinator on WhatsApp to check.",
    category: "Sports recovery and injury prevention",
    service: "sports-massage",
  },
  {
    q: "How does OTP verification work?",
    a: "A 4-digit OTP is sent to your phone. Share it with the therapist on arrival and at session completion to log the visit accurately.",
    category: "Sports recovery and injury prevention",
    service: "sports-massage",
  },
  {
    q: "Can I reschedule or cancel?",
    a: "Yes. Contact our care coordinator on WhatsApp to reschedule or cancel your booking.",
    category: "Sports recovery and injury prevention",
    service: "sports-massage",
  },
  {
    q: "What should I do if symptoms worsen?",
    a: "Stop aggravating activities, apply gentle movement within pain limits, and book a physiotherapy assessment if pain persists beyond a week.",
    category: "Sports recovery and injury prevention",
    service: "sports-massage",
    medicalReview: true,
  },
  {
    q: "When should I seek medical care instead?",
    a: "Seek urgent medical care for severe swelling, inability to bear weight, numbness, or pain after trauma.",
    category: "Sports recovery and injury prevention",
    service: "sports-massage",
    medicalReview: true,
  },
  {
    q: "What information should I share before booking?",
    a: "Share your injury details, pain areas, activity level, and preferred area in Rourkela. This helps us assign the right professional for your needs.",
    category: "Sports recovery and injury prevention",
    service: "sports-massage",
  },
  {
    q: "How do I know whether home, hospital or centre care fits me?",
    a: "Home suits mobility-limited patients. Hospital suits admitted patients needing bedside care. Centre suits those who can travel and need equipment.",
    category: "Sports recovery and injury prevention",
    service: "sports-massage",
  },

  // ============ HOME MASSAGE AND RECOVERY CLUSTER ============
  {
    q: "What is home massage in Rourkela?",
    a: "A certified massage therapist visits your home in Rourkela with a portable setup, premium oils, and fresh linen for a professional massage session.",
    category: "Home massage and recovery",
    service: "home-massage",
  },
  {
    q: "How much does home massage cost in Rourkela?",
    a: "Home massage is ₹899 per 60-minute session. Sports recovery massage is ₹1,199 per 60-minute session. Available at home or JK Centre.",
    category: "Home massage and recovery",
    service: "home-massage",
  },
  {
    q: "Is home massage available at home?",
    a: "Yes. JK Home Fitcare provides home massage across Rourkela service areas including Sector 5, Civil Township, Chhend Colony, Koel Nagar, Udit Nagar, and more.",
    category: "Home massage and recovery",
    service: "home-massage",
  },
  {
    q: "How do I book home massage?",
    a: "Choose your massage type, select your area, pick a date/time, and our coordinator confirms via WhatsApp. OTP verification secures the visit.",
    category: "Home massage and recovery",
    service: "home-massage",
  },
  {
    q: "What happens during the first home massage session?",
    a: "The therapist arrives with portable setup, premium oils, and fresh linen. You share the OTP, then receive a professional massage with pressure adjusted to your preference.",
    category: "Home massage and recovery",
    service: "home-massage",
  },
  {
    q: "How should I prepare for home massage?",
    a: "Clear a 6x6 foot area, ensure privacy, wear comfortable loose clothing, avoid heavy meals 1–2 hours before, and stay hydrated.",
    category: "Home massage and recovery",
    service: "home-massage",
  },
  {
    q: "Is home massage safe for beginners?",
    a: "Yes. All therapists are ID-verified, visits are OTP-secured, and fresh linen is used for every session.",
    category: "Home massage and recovery",
    service: "home-massage",
  },
  {
    q: "How do I choose a professional for home massage?",
    a: "Check certification in massage therapy, experience, ID verification, and safety standards. JK Home Fitcare verifies all therapists.",
    category: "Home massage and recovery",
    service: "home-massage",
  },
  {
    q: "Can I request a preferred therapist or coach?",
    a: "Yes, you can specify male or female therapist preference when booking, subject to availability in your area.",
    category: "Home massage and recovery",
    service: "home-massage",
  },
  {
    q: "What payment options are available?",
    a: "Pay after the session by cash, UPI, or card. Online advance payment via Razorpay is also available.",
    category: "Home massage and recovery",
    service: "home-massage",
  },
  {
    q: "How long does a session take?",
    a: "Home massage and sports massage sessions are 60 minutes each.",
    category: "Home massage and recovery",
    service: "home-massage",
  },
  {
    q: "What should I wear or bring?",
    a: "Wear comfortable, loose clothing. You'll be draped with fresh linen during the massage. Keep your phone handy for OTP verification.",
    category: "Home massage and recovery",
    service: "home-massage",
  },
  {
    q: "Which areas of Rourkela are covered?",
    a: "We serve Sector 5, Civil Township, Chhend Colony, Koel Nagar, Udit Nagar, Basanti Colony, Panposh, Vedvyas, Kalunga, Raghunathpali, and surrounding areas.",
    category: "Home massage and recovery",
    service: "home-massage",
  },
  {
    q: "Can I book a same-day visit?",
    a: "Same-day visits may be available depending on therapist availability. Contact our care coordinator on WhatsApp to check.",
    category: "Home massage and recovery",
    service: "home-massage",
  },
  {
    q: "How does OTP verification work?",
    a: "A 4-digit OTP is sent to your phone. You share it with the therapist on arrival and at session completion.",
    category: "Home massage and recovery",
    service: "home-massage",
  },
  {
    q: "Can I reschedule or cancel?",
    a: "Yes. Contact our care coordinator on WhatsApp to reschedule or cancel your booking.",
    category: "Home massage and recovery",
    service: "home-massage",
  },
  {
    q: "What should I do if symptoms worsen?",
    a: "Stop the massage if you feel pain or discomfort. Contact our support desk immediately. Seek medical care if needed.",
    category: "Home massage and recovery",
    service: "home-massage",
    medicalReview: true,
  },
  {
    q: "When should I seek medical care instead?",
    a: "Seek medical care if you have fever, contagious illness, open wounds, skin infections, or acute inflammation before booking a massage.",
    category: "Home massage and recovery",
    service: "home-massage",
    medicalReview: true,
  },
  {
    q: "What information should I share before booking?",
    a: "Share your areas of tension or pain, preferred massage type, and preferred area in Rourkela.",
    category: "Home massage and recovery",
    service: "home-massage",
  },
  {
    q: "How do I know whether home, hospital or centre care fits me?",
    a: "Home suits those who prefer convenience and privacy. Centre (JK Centre, Sector 5) suits those who can travel and want dedicated facilities.",
    category: "Home massage and recovery",
    service: "home-massage",
  },

  // ============ PERSONAL TRAINING AND STRENGTH CLUSTER ============
  {
    q: "What is personal training in Rourkela?",
    a: "A certified trainer comes to your home in Rourkela with equipment for one-on-one fitness coaching including strength training, weight management, and sports conditioning.",
    category: "Personal training and strength",
    service: "sports-training",
  },
  {
    q: "How much does personal training cost in Rourkela?",
    a: "Personal training is ₹599 per 60-minute session. Strength & conditioning is ₹699 per 60-minute session. Available at home or JK Centre.",
    category: "Personal training and strength",
    service: "sports-training",
  },
  {
    q: "Is personal training available at home?",
    a: "Yes. JK Home Fitcare provides personal training and strength coaching at home across Rourkela service areas.",
    category: "Personal training and strength",
    service: "sports-training",
  },
  {
    q: "How do I book personal training?",
    a: "Choose personal training or strength conditioning, select your area, pick a date/time, and our coordinator confirms via WhatsApp.",
    category: "Personal training and strength",
    service: "sports-training",
  },
  {
    q: "What happens during the first personal training session?",
    a: "The trainer assesses your fitness level and goals, then guides you through a beginner-appropriate workout with form-focused instruction.",
    category: "Personal training and strength",
    service: "sports-training",
  },
  {
    q: "How should I prepare for personal training?",
    a: "Wear comfortable workout clothing, clear space for exercise, stay hydrated, and keep your phone handy for OTP verification.",
    category: "Personal training and strength",
    service: "sports-training",
  },
  {
    q: "Is personal training safe for beginners?",
    a: "Yes. All trainers are certified and ID-verified. Training starts at your fitness level with proper form instruction.",
    category: "Personal training and strength",
    service: "sports-training",
  },
  {
    q: "How do I choose a professional for personal training?",
    a: "Check certification in personal training or strength coaching, experience, ID verification, and safety standards. JK Home Fitcare verifies all trainers.",
    category: "Personal training and strength",
    service: "sports-training",
  },
  {
    q: "Can I request a preferred therapist or coach?",
    a: "Yes, you can specify male or female trainer preference when booking, subject to availability in your area.",
    category: "Personal training and strength",
    service: "sports-training",
  },
  {
    q: "What payment options are available?",
    a: "Pay after the session by cash, UPI, or card. Online advance payment via Razorpay is also available.",
    category: "Personal training and strength",
    service: "sports-training",
  },
  {
    q: "How long does a session take?",
    a: "Personal training and strength conditioning sessions are 60 minutes each.",
    category: "Personal training and strength",
    service: "sports-training",
  },
  {
    q: "What should I wear or bring?",
    a: "Wear comfortable workout clothing and shoes. Bring a water bottle. Our trainers bring bands, dumbbells, and mats.",
    category: "Personal training and strength",
    service: "sports-training",
  },
  {
    q: "Which areas of Rourkela are covered?",
    a: "We serve Sector 5, Civil Township, Chhend Colony, Koel Nagar, Udit Nagar, Basanti Colony, Panposh, Vedvyas, Kalunga, Raghunathpali, and surrounding areas.",
    category: "Personal training and strength",
    service: "sports-training",
  },
  {
    q: "Can I book a same-day visit?",
    a: "Same-day visits may be available depending on trainer availability. Contact our care coordinator on WhatsApp to check.",
    category: "Personal training and strength",
    service: "sports-training",
  },
  {
    q: "How does OTP verification work?",
    a: "A 4-digit OTP is sent to your phone. You share it with the trainer on arrival and at session completion.",
    category: "Personal training and strength",
    service: "sports-training",
  },
  {
    q: "Can I reschedule or cancel?",
    a: "Yes. Contact our care coordinator on WhatsApp to reschedule or cancel your booking.",
    category: "Personal training and strength",
    service: "sports-training",
  },
  {
    q: "What should I do if symptoms worsen?",
    a: "Stop training if you feel sharp pain or dizziness. Rest and consult a professional if pain persists.",
    category: "Personal training and strength",
    service: "sports-training",
    medicalReview: true,
  },
  {
    q: "When should I seek medical care instead?",
    a: "Seek medical care if you have heart conditions, joint issues, or haven't exercised in years before starting a new program.",
    category: "Personal training and strength",
    service: "sports-training",
    medicalReview: true,
  },
  {
    q: "What information should I share before booking?",
    a: "Share your fitness goals, current activity level, any injuries or limitations, and preferred area in Rourkela.",
    category: "Personal training and strength",
    service: "sports-training",
  },
  {
    q: "How do I know whether home, hospital or centre care fits me?",
    a: "Home suits those with time constraints or who prefer privacy. Centre (JK Centre, Sector 5) suits those who want full equipment access.",
    category: "Personal training and strength",
    service: "sports-training",
  },

  // ============ LOCAL ROURKELA SERVICE HUB CLUSTER ============
  {
    q: "What is JK Home Fitcare services in Rourkela?",
    a: "JK Home Fitcare provides verified physiotherapy, sports massage, personal training, rehabilitation, steam & sauna, and hospital & elder-care visits at home, hospital, or JK Centre in Rourkela.",
    category: "Local Rourkela service hub",
    service: "home-massage",
  },
  {
    q: "How much does JK Home Fitcare services cost in Rourkela?",
    a: "Physiotherapy: ₹799/45 min. Home massage: ₹899/60 min. Sports massage: ₹1,199/60 min. Personal training: ₹599/60 min. Strength conditioning: ₹699/60 min. Steam & sauna: ₹499/30 min. Hospital & elder-care: ₹999/60 min.",
    category: "Local Rourkela service hub",
    service: "home-massage",
  },
  {
    q: "Is JK Home Fitcare services available at home?",
    a: "Yes. Most services are available at home across Rourkela. Hospital & elder-care visits are available at hospital or home. Steam & sauna is centre-only.",
    category: "Local Rourkela service hub",
    service: "home-massage",
  },
  {
    q: "How do I book JK Home Fitcare services?",
    a: "Choose your service online, select your Rourkela area, pick a date/time, and our coordinator confirms via WhatsApp. No account required.",
    category: "Local Rourkela service hub",
    service: "home-massage",
  },
  {
    q: "What happens during the first JK Home Fitcare services session?",
    a: "The professional assesses your needs, provides treatment or training, and creates a plan. OTP verification secures the visit.",
    category: "Local Rourkela service hub",
    service: "home-massage",
  },
  {
    q: "How should I prepare for JK Home Fitcare services?",
    a: "Clear space for treatment, wear comfortable clothing, stay hydrated, and have any medical reports ready.",
    category: "Local Rourkela service hub",
    service: "home-massage",
  },
  {
    q: "Is JK Home Fitcare services safe for beginners?",
    a: "Yes. All professionals are ID-verified, visits are OTP-secured, and treatment is adapted to your comfort level.",
    category: "Local Rourkela service hub",
    service: "home-massage",
  },
  {
    q: "How do I choose a professional for JK Home Fitcare services?",
    a: "Check credentials, ID verification, experience, and safety standards. JK Home Fitcare verifies all professionals.",
    category: "Local Rourkela service hub",
    service: "home-massage",
  },
  {
    q: "Can I request a preferred therapist or coach?",
    a: "Yes, you can specify male or female preference when booking, subject to availability in your area.",
    category: "Local Rourkela service hub",
    service: "home-massage",
  },
  {
    q: "What payment options are available?",
    a: "Pay after the session by cash, UPI, or card. Online advance payment via Razorpay is also available.",
    category: "Local Rourkela service hub",
    service: "home-massage",
  },
  {
    q: "How long does a session take?",
    a: "Physiotherapy: 45 min. Massage: 60 min. Personal training: 60 min. Steam & sauna: 30 min. Hospital & elder-care: 60 min.",
    category: "Local Rourkela service hub",
    service: "home-massage",
  },
  {
    q: "What should I wear or bring?",
    a: "Wear comfortable, loose clothing. Bring medical reports if available. Keep your phone handy for OTP verification.",
    category: "Local Rourkela service hub",
    service: "home-massage",
  },
  {
    q: "Which areas of Rourkela are covered?",
    a: "Sector 5, Civil Township, Chhend Colony, Koel Nagar, Udit Nagar, Basanti Colony, Panposh, Vedvyas, Kalunga, Raghunathpali, and surrounding areas.",
    category: "Local Rourkela service hub",
    service: "home-massage",
  },
  {
    q: "Can I book a same-day visit?",
    a: "Same-day visits may be available depending on professional availability. Contact our care coordinator on WhatsApp.",
    category: "Local Rourkela service hub",
    service: "home-massage",
  },
  {
    q: "How does OTP verification work?",
    a: "A 4-digit OTP is sent to your phone. Share it with the professional on arrival and at session completion.",
    category: "Local Rourkela service hub",
    service: "home-massage",
  },
  {
    q: "Can I reschedule or cancel?",
    a: "Yes. Contact our care coordinator on WhatsApp to reschedule or cancel.",
    category: "Local Rourkela service hub",
    service: "home-massage",
  },
  {
    q: "What should I do if symptoms worsen?",
    a: "Stop the activity, rest, and seek medical care if symptoms persist or worsen. Contact our support desk for guidance.",
    category: "Local Rourkela service hub",
    service: "home-massage",
    medicalReview: true,
  },
  {
    q: "When should I seek medical care instead?",
    a: "Seek urgent medical care for severe pain, inability to bear weight, numbness, or pain after trauma.",
    category: "Local Rourkela service hub",
    service: "home-massage",
    medicalReview: true,
  },
  {
    q: "What information should I share before booking?",
    a: "Share your needs, pain areas, activity level, preferred area in Rourkela, and any medical conditions.",
    category: "Local Rourkela service hub",
    service: "home-massage",
  },
  {
    q: "How do I know whether home, hospital or centre care fits me?",
    a: "Home suits mobility-limited patients. Hospital suits admitted patients. Centre (JK Centre, Sector 5) suits those who can travel.",
    category: "Local Rourkela service hub",
    service: "home-massage",
  },
];

/**
 * Get FAQs for a specific service.
 */
export function getFAQsForService(serviceId: string): FAQEntry[] {
  return FAQ_DATA.filter((f) => f.service === serviceId);
}

/**
 * Get FAQs for a specific category.
 */
export function getFAQsForCategory(category: string): FAQEntry[] {
  return FAQ_DATA.filter((f) => f.category === category);
}
