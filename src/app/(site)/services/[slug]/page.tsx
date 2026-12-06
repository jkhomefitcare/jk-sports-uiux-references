import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Avatar, Stars, VerifiedBadge } from "@/components/ui";
import { IconBolt } from "@/components/icons";
import { MODE_LABEL, SERVICES, TRAINERS } from "@/lib/data";
import { inr } from "@/lib/utils";

export function generateStaticParams() {
  return SERVICES.map((s) => ({ slug: s.id }));
}

export default async function ServiceDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const s = SERVICES.find((x) => x.id === slug);
  if (!s) notFound();
  const team = TRAINERS.filter((t) => t.services.includes(s.id)).slice(0, 4);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <Link href="/services" className="text-sm text-sage-600 hover:underline">← All services</Link>
      <div className="mt-4 grid gap-10 lg:grid-cols-[1fr_380px]">
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <Image src={s.image} alt={s.name} width={640} height={384} loading="lazy" className="h-72 w-full rounded-3xl object-cover sm:h-96" />
          <h1 className="font-display mt-8 text-4xl font-semibold text-sage-900">{s.emoji} {s.name}</h1>
          <p className="mt-2 text-lg text-sage-700/85">{s.tagline}</p>
          <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
            <span className="flex items-center gap-1.5"><Stars value={5} size={15} /> <b>4.9</b> (320 reviews)</span>
            {s.modes.map((m) => <span key={m} className="rounded-full bg-sage-100 px-3 py-1 text-xs font-medium text-sage-800">{MODE_LABEL[m]}</span>)}
          </div>
          <p className="mt-6 leading-relaxed text-sage-800">{s.description}</p>

          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            <div className="card p-6">
              <h3 className="font-display text-lg font-semibold">What&apos;s included</h3>
              <ul className="mt-3 space-y-2 text-sm text-sage-800">
                {s.includes.map((i) => <li key={i} className="flex gap-2"><span className="text-sage-500">✓</span>{i}</li>)}
              </ul>
            </div>
            <div className="card p-6">
              <h3 className="font-display text-lg font-semibold">Benefits</h3>
              <ul className="mt-3 space-y-2 text-sm text-sage-800">
                {s.benefits.map((i) => <li key={i} className="flex gap-2"><span className="text-clay">●</span>{i}</li>)}
              </ul>
            </div>
          </div>

          <h3 className="font-display mt-10 text-2xl font-semibold">Therapists for this service</h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {team.map((t) => (
              <div key={t.id} className="card flex items-center gap-4 p-4">
                <Avatar name={t.name} color={t.color} size={52} />
                <div className="min-w-0">
                  <p className="font-semibold">{t.name}</p>
                  <p className="text-xs text-sage-600">{t.role} · {t.exp} yrs</p>
                  <div className="mt-1 flex items-center gap-2 text-xs"><Stars value={t.rating} size={12} /> {t.rating}</div>
                  <div className="mt-1.5"><VerifiedBadge /></div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <aside>
          <div className="card sticky top-32 p-6">
            <p className="text-sm text-sage-600">Price per session</p>
            <p className="font-display text-4xl font-semibold text-sage-900">{inr(s.price)}</p>
            <p className="text-sm text-sage-600">{s.duration} minutes · all-inclusive</p>
            <div className="my-5 space-y-2 rounded-2xl bg-sage-50 p-4 text-sm text-sage-800">
              <div className="flex justify-between"><span>Session</span><span>{inr(s.price)}</span></div>
              <div className="flex justify-between"><span>Travel / service fee</span><span className="text-sage-600">Included</span></div>
              <div className="flex justify-between border-t border-sage-200 pt-2 font-semibold"><span>Total</span><span>{inr(s.price)}</span></div>
            </div>
            <Link href={`/book?service=${s.id}`} className="btn btn-primary w-full py-3.5 text-base">Book this service</Link>
            <Link href={`/book?service=${s.id}&same=1`} className="btn btn-ghost mt-3 w-full"><IconBolt className="mr-1 inline h-4 w-4 -translate-y-px" /> Need it today? Same-day</Link>
            <ul className="mt-5 space-y-2 text-xs text-sage-600">
              <li>✓ Pay after the session (cash / UPI) or online</li>
              <li>✓ ID-verified trainer, OTP-secured visit</li>
              <li>✓ Free reschedule up to 3 hours before</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
