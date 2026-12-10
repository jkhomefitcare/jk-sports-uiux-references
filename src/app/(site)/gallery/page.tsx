import type { Metadata } from "next";
import GalleryClient from "./GalleryClient";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.jkhomefitcare.in";

export const metadata: Metadata = {
  title: "Wellness Tips, News & Gallery | JK Home Fitcare",
  description: "Physio-approved wellness tips, news and photos from JK Home Fitcare, Rourkela.",
  alternates: { canonical: `${SITE_URL}/gallery` },
};

export default function GalleryPage() {
  return <GalleryClient />;
}
