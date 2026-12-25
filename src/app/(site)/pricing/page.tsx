import { redirect } from "next/navigation";

// The services page now doubles as the pricing page: every service lists its
// price and a Book button. /pricing is kept as a redirect so existing links
// still resolve instead of showing a separate catalog page.
export default function PricingPage() {
  redirect("/services");
}
