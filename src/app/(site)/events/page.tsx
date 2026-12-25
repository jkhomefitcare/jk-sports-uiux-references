import EventsClient from "./EventsClient";

import { SITE_URL } from "@/lib/site";

export const revalidate = 3600;

export const metadata = {
  title: "Events & Workshops in Rourkela | JK Home Fitcare",
  description: "Fitness challenges, 5K runs and injury-prevention workshops run by JK Home Fitcare in Rourkela. Register online in minutes.",
  alternates: { canonical: `${SITE_URL}/events` },
};

export default function EventsPage() {
  return <EventsClient />;
}
