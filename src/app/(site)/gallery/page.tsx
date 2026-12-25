import type { Metadata } from "next";
import GalleryClient from "./GalleryClient";

import { SITE_URL } from "@/lib/site";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Wellness Tips, News & Gallery | JK Home Fitcare",
  description: "Physio-approved wellness tips, news and photos from JK Home Fitcare, Rourkela.",
  alternates: { canonical: `${SITE_URL}/gallery` },
};

export default function GalleryPage() {
  return <GalleryClient />;
}
