import type { Metadata } from "next";
import { JoinClient } from "./JoinClient";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.jkhomefitcare.in";

export const metadata: Metadata = {
  title: "Join as a Trainer — JK Home Fitcare",
  description: "Join JK Home Fitcare as a certified trainer, therapist or coach in Rourkela.",
  alternates: { canonical: `${SITE_URL}/join` },
};

export default function JoinPage() {
  return <JoinClient />;
}
