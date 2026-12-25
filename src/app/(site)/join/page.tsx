import type { Metadata } from "next";
import { JoinClient } from "./JoinClient";

import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Join as a Trainer — JK Home Fitcare",
  description: "Join JK Home Fitcare as a certified trainer, therapist or coach in Rourkela.",
  alternates: { canonical: `${SITE_URL}/join` },
};

export default function JoinPage() {
  return <JoinClient />;
}
