import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EVENTS } from "@/lib/data";
import EventClient from "./EventClient";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.jkhomefitcare.in";

export function generateStaticParams() {
  return EVENTS.map((e) => ({ id: e.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const e = EVENTS.find((ev) => ev.id === id);
  if (!e) return {};
  const suffix = ` Date: ${e.date}. Venue: ${e.venue}.`;
  const maxDesc = 160 - suffix.length;
  const desc =
    e.description.length > maxDesc
      ? e.description.slice(0, maxDesc).trimEnd()
      : e.description;
  return {
    title: `${e.name} | JK Home Fitcare`,
    description: `${desc}${suffix}`,
    alternates: { canonical: `${SITE_URL}/events/${e.id}` },
  };
}

export default async function EventPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!EVENTS.find((e) => e.id === id)) notFound();
  const e = EVENTS.find((ev) => ev.id === id)!;
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Event",
            name: e.name,
            description: e.description,
            startDate: `${e.date}T00:00:00+05:30`,
            eventStatus: "https://schema.org/EventScheduled",
            eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
            location: {
              "@type": "Place",
              name: e.venue,
              address: {
                "@type": "PostalAddress",
                addressLocality: "Rourkela",
                addressRegion: "Odisha",
                addressCountry: "IN",
              },
            },
            offers: {
              "@type": "Offer",
              price: e.fee,
              priceCurrency: "INR",
              url: `${SITE_URL}/events/${e.id}`,
              availability: "https://schema.org/InStock",
            },
            organizer: {
              "@type": "Organization",
              name: "JK Home Fitcare",
              url: SITE_URL,
            },
          }),
        }}
      />
      <EventClient id={id} />
    </>
  );
}
