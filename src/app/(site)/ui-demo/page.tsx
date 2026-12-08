"use client";

import ArrowFillButton from "@/components/ui/arrow-fill-button";

export default function ArrowFillButtonDemo() {
  return (
    <div className="mx-auto flex min-h-[60vh] w-full flex-col items-center justify-center gap-10 p-12">
      <h1 className="font-headline-lg text-headline-lg text-on-surface">Arrow Fill Button — demo</h1>

      <div className="flex flex-col items-center gap-6">
        {/* Brand default (primary green) */}
        <ArrowFillButton
          btnText="Book a session"
          href="/book"
        />

        {/* Secondary-toned override (clay) */}
        <ArrowFillButton
          btnText="Chat on WhatsApp"
          href="/contact"
          bgColor="#96472d"
          textColor="#ffffff"
          fillBgColor="#ffdbd0"
          fillTextColor="#3a0b00"
          hoverFillBgColor="#ffffff"
          hoverFillTextColor="#96472d"
        />

        {/* Light variant (for dark banners) */}
        <ArrowFillButton
          btnText="View all services"
          href="/services"
          bgColor="#ffffff"
          textColor="#0d5c4b"
          fillBgColor="#0d5c4b"
          fillTextColor="#ffffff"
          hoverFillBgColor="#0d5c4b"
          hoverFillTextColor="#ffffff"
        />
      </div>
    </div>
  );
}
