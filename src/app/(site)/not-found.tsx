import Link from "next/link";
import ArrowFillButton from "@/components/ui/arrow-fill-button";
import { BUSINESS } from "@/lib/data";

export default function NotFound() {
  return (
    <div className="mx-auto w-full max-w-7xl px-6 py-20 text-center">
      <p className="text-8xl font-bold text-on-surface-variant/20">404</p>
      <h1 className="mt-4 font-display-xl-mobile text-display-xl-mobile text-on-surface">
        Page not found
      </h1>
      <p className="mt-4 font-body-lg text-body-lg text-on-surface-variant max-w-xl mx-auto">
        We couldn&apos;t find the page you&apos;re looking for. It might have been moved or doesn&apos;t exist.
      </p>
      <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center">
        <ArrowFillButton btnText="Go home" href="/" />
        <Link
          href={`https://wa.me/${BUSINESS.phone.replace(/\D/g, "")}?text=${encodeURIComponent("Hi JK Home Fitcare, I couldn't find what I was looking for.")}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#25d366] text-white font-label-lg text-label-lg hover:bg-[#128c7e] transition-colors"
        >
          <span>WhatsApp</span>
        </Link>
      </div>
    </div>
  );
}