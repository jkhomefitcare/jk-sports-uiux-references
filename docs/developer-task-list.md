# Developer Task List — "Problem's Softwares"

Source: handwritten diary list, Saturday 24 May 2003 (owner's notebook).
Checked against the current website on 2026-12-31. **Item 9 is circled in the diary = highest priority.**

Owner inputs still needed are marked **[OWNER]** — please confirm these before starting those tasks.

---

## Task 1 — Logo
- [ ] Finalise and place the correct JK Sports / JK Homefit logo (header, footer, favicon).
- Status: logo exists in nav, needs owner confirmation it is the final version.
- **[OWNER]** Confirm logo file is the final one.

## Task 2 — Tagline
- [ ] Add/finalise the brand tagline under the logo on the website.
- **[OWNER]** Provide exact tagline text.

## Task 3 — Update Gmail on website
- [ ] Update/show the correct public Gmail address on the website (footer + contact page).
- Status: NO public Gmail is shown anywhere on the site today (only the internal admin login email exists in code).
- **[OWNER]** Provide the correct public Gmail address.

## Task 4 — Add Facebook + Instagram links
- [ ] Add Facebook and Instagram links (footer + contact page), opening in a new tab.
- Status: neither link exists on the site today.
- **[OWNER]** Provide Facebook page URL and Instagram profile URL.

## Task 5 — About the Founder: Jitendra Kumar
- [ ] Add an "About Founder" section/page: **Jitendra Kumar and his experiences**.
- Status: no founder section exists today.
- **[OWNER]** Provide founder photo, bio and experience details (years, qualifications, sports background).

## Task 6 — Remove "Physiotherapy" and "Hospital" words everywhere
- [ ] Remove the words **Physiotherapy** and **Hospital** from the whole website: service names, descriptions, FAQs, blog pages, footer, prices list.
- Status: currently everywhere — in the service list ("Physiotherapy Session", "Hospital & Elder-Care Visit"), the full FAQ section, blog pages, header/footer copy and the price list (20+ files).
- ⚠️ **[OWNER] Decision needed before work starts:** are the *services themselves* to be renamed/removed, or only the words in public text? Renaming services also affects page links (URLs) and existing bookings/prices. Suggest: rename in public copy first, keep internal codes unchanged.

## Task 7 — Problem facing on Booking
- [ ] Reproduce and fix the booking problem end-to-end (home page → service → date/time → confirm → "My Bookings").
- Status: booking had repeated errors recently (booking details not loading, page crashes on My Bookings) — several fixes already shipped; needs a final full test on a real phone.
- **[OWNER]** Note the exact problem faced (which step, screenshot if possible).

## Task 8 — "Remove" (incomplete in diary)
- [ ] Diary only says "Remove" — removed what?
- ⚠️ **[OWNER]** Please complete this item: what exactly should be removed from the website?

## Task 9 — ⭐ Exercise Plan (Problem) — CIRCLED / HIGHEST PRIORITY
Admin → Workout Plans (`/admin/workout-plans`) is broken. Verified bugs:

1. **Editing a plan deletes all its exercises.** Edit does not load existing exercises; saving replaces the full list with empty — plan becomes blank after any edit+save. *(Data loss — fix first.)*
2. **Cover image / PDF / exercise image upload does not work.** Upload buttons open a picker that does nothing; even if a file is picked, a temporary link is saved instead of uploading — so images/PDF break after refresh.
3. **Deactivated plans disappear** after page refresh and cannot be re-activated.
4. **Items count always shows 0** in the plan list.
5. **Modal stays open after Edit-save**; search box in the plans list does nothing.
6. **Blank exercise rows** cause the whole save to fail with an error, with no indication which row is wrong.

Backend (API/database) is working; these are fixes needed in the admin plans page only.

---

## Website text blocks from the diary (for Contact / Footer / Visit section)

> **Visit us in Sector 5, Rourkela.**
> Our calm, sunlit.....
> *(diary text incomplete — [OWNER] please complete this sentence)*

> **Only Office Address:**
> JK Homefit
> JK Sports
> RMC Shop 62
> Rourkela Station Road, Rourkela — 769001

> **Studio Hours**
> Mon–Sun
> *([OWNER] please add timings, e.g. 7 AM – 9 PM)*

⚠️ Note: the website currently shows a different address (Gopabandhu Palli, near Electry Office, Rourkela 769001) and "JK Centre, Sector 5". Owner to confirm: replace everywhere with the RMC Shop 62 office address above, and keep Sector 5 only as "Visit us" studio text (if applicable).

---

## Owner confirmations needed (blockers)
1. Final logo file + tagline text (Tasks 1–2)
2. Correct public Gmail (Task 3)
3. Facebook + Instagram URLs (Task 4)
4. Founder photo + bio/experience text (Task 5)
5. Task 6: rename services too, or public words only? (Task 6)
6. Task 7: exact booking problem faced (Task 7)
7. Task 8: remove what? (Task 8)
8. Complete "Visit us…" text + studio timings; confirm office address replacement (blocks above)
