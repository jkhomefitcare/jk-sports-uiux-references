"use client";

import { useState } from "react";

const TESTIMONIALS = [
  { quote: "My father needed post-knee surgery physiotherapy at home in Sector 5. Dr. Anirudh arrived on time, verified the OTP, and had him walking confidently within three weeks.", author: "— Ritika Mishra, Civil Township, Rourkela" },
  { quote: "Booking took one phone call. Priyanka's mobility sessions completely fixed my lower-back stiffness from desk work.", author: "— Sourav Das, Chhend, Rourkela" },
  { quote: "Clean, punctual, and deeply respectful. Knowing every specialist is ID-verified gives our family real peace of mind.", author: "— Meenakshi Panda, Koelnagar, Rourkela" },
];

export default function TestimonialCarousel() {
  const [idx, setIdx] = useState(0);
  const t = TESTIMONIALS[idx];
  return (
    <div className="relative z-10 mx-auto max-w-4xl px-6 text-center">
      <span className="mb-4 block font-display-xl text-display-xl leading-none text-secondary">“</span>
      <blockquote className="font-headline-md text-headline-md italic text-on-surface md:font-headline-lg md:text-headline-lg">{t.quote}</blockquote>
      <p className="mt-6 font-label-lg text-label-lg text-on-surface-variant">{t.author}</p>
      <div className="mt-8 flex items-center justify-center gap-4">
        <button
          type="button"
          onClick={() => setIdx((idx - 1 + TESTIMONIALS.length) % TESTIMONIALS.length)}
          className="rounded-full border border-outline-variant bg-surface-container-lowest px-4 py-2 font-label-sm text-label-sm text-on-surface transition-colors hover:bg-surface-container-low"
        >
          ← Prev.
        </button>
        <button
          type="button"
          onClick={() => setIdx((idx + 1) % TESTIMONIALS.length)}
          className="rounded-full border border-outline-variant bg-surface-container-lowest px-4 py-2 font-label-sm text-label-sm text-on-surface transition-colors hover:bg-surface-container-low"
        >
          Next →
        </button>
      </div>
    </div>
  );
}
