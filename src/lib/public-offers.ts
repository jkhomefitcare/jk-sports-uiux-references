/**
 * Shared client-side offers cache so HeroOffer and OfferBar fetch the public
 * offers once instead of making two separate requests. Uses a module-level
 * promise cache keyed by the fetch call — subsequent callers get the same
 * in-flight or resolved promise.
 */
import { getPublicOffers } from "@/lib/api";

let offersPromise: Promise<Awaited<ReturnType<typeof getPublicOffers>>> | null = null;

export function usePublicOffers() {
  if (!offersPromise) {
    offersPromise = getPublicOffers();
  }
  return offersPromise;
}
