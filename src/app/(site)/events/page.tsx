import EventsClient from "./EventsClient";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.jkhomefitcare.in";

export const metadata = {
  title: "Events & Workshops in Rourkela | JK Home Fitcare",
  description: "Fitness challenges, 5K runs and injury-prevention workshops run by JK Home Fitcare in Rourkela. Register online in minutes.",
  alternates: { canonical: `${SITE_URL}/events` },
};

export default function EventsPage() {
  return <EventsClient />;
}
