import type { Metadata } from "next";
import CareTeamClient from "./CareTeamClient";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.jkhomefitcare.in";

export const metadata: Metadata = {
  title: "Care Team — Physiotherapists & Trainers | JK Home Fitcare",
  description:
    "Meet JK Home Fitcare's verified physiotherapists, sports massage therapists and trainers serving Rourkela.",
  alternates: { canonical: `${SITE_URL}/care-team` },
};

export default function CareTeamPage() {
  return <CareTeamClient />;
}
