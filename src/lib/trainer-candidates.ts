/**
 * Shared trainer candidate ranking for the Admin booking drawer and the
 * inline bookings-table selector. Pure: inputs only, no store/clerk imports.
 */
export interface RankableTrainer {
  id: string;
  name: string;
  gender: string;
  services: string[];
  areas?: string[];
  area?: string;
  color?: string;
  photo?: string;
  exp?: number;
  rating?: number;
  reviews?: number;
  offDuty?: boolean;
}

export interface RankableBooking {
  id: string;
  service: string;
  area: string;
  date: string;
  therapistPref: "any" | "male" | "female";
  trainerId?: string;
  status: string;
}

export function rankTrainerCandidates(
  booking: RankableBooking,
  trainers: RankableTrainer[],
  bookings: RankableBooking[],
  offTrainerIds: string[],
) {
  // Never hide trainers by service: service-matching trainers rank first,
  // mismatches stay visible (flagged) so the owner can still assign anyone.
  return trainers
    .map((t) => {
      const load = bookings.filter(
        (x) => x.trainerId === t.id && x.date === booking.date && ["assigned", "arrived", "in_service"].includes(x.status),
      ).length;
      const onJob = bookings.some((x) => x.trainerId === t.id && ["arrived", "in_service"].includes(x.status));
      const off = (t.offDuty ?? false) || offTrainerIds.includes(t.id);
      const st = off ? "off" : onJob ? "on_job" : "available";
      const pref = booking.therapistPref === "any" || (booking.therapistPref === "female") === (t.gender === "f");
      const areaMatch = (t.areas ?? []).includes(booking.area);
      const serviceMatch = t.services.includes(booking.service);
      return { t, st: st as "available" | "on_job" | "off", pref, load, areaMatch, serviceMatch };
    })
    .sort(
      (a, c) =>
        Number(c.pref) - Number(a.pref) ||
        Number(c.serviceMatch) - Number(a.serviceMatch) ||
        Number(c.areaMatch) - Number(a.areaMatch) ||
        (a.st === "available" ? 0 : 1) - (c.st === "available" ? 0 : 1) ||
        a.load - c.load ||
        (c.t.rating ?? 0) - (a.t.rating ?? 0),
    );
}
