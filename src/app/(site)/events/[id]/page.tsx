import { notFound } from "next/navigation";
import { EVENTS } from "@/lib/data";
import EventClient from "./EventClient";

export function generateStaticParams() {
  return EVENTS.map((e) => ({ id: e.id }));
}

export default async function EventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!EVENTS.find((e) => e.id === id)) notFound();
  return <EventClient id={id} />;
}
