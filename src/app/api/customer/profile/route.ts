import { db } from "@/db/index";
import { customers as customersTable } from "@/db/schema";
import { apiSession, err, ok, readJson, unpackError } from "@/lib/api-server";
import { z } from "zod";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

const patchSchema = z.object({
  photo: z.string().url().optional().nullable(),
  bio: z.string().max(500).optional().nullable(),
});

/* GET /api/customer/profile — current customer's own profile */
export async function GET(request: Request) {
  const session = await apiSession();
  if (!session) return err("unauthorized", "Login required", 401);
  try {
    const [row] = await db
      .select()
      .from(customersTable)
      .where(eq(customersTable.clerkUserId, session.userId))
      .limit(1);
    if (!row) return err("not_found", "No customer profile found — book a session first", 404);
    return ok({
      name: row.name,
      phone: row.phoneE164,
      photo: row.photo ?? null,
      bio: row.bio ?? null,
      area: row.area ?? null,
      address: row.address ?? null,
    });
  } catch (e) {
    return unpackError(e);
  }
}

/* PATCH /api/customer/profile — update own photo/bio (creates the customer
   record linked to this Clerk account on first save) */
export async function PATCH(request: Request) {
  const session = await apiSession();
  if (!session) return err("unauthorized", "Login required", 401);
  const parsed = patchSchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", "Invalid update", 400);
  try {
    const [existing] = await db
      .select()
      .from(customersTable)
      .where(eq(customersTable.clerkUserId, session.userId))
      .limit(1);

    if (existing) {
      await db
        .update(customersTable)
        .set({
          ...(parsed.data.photo !== undefined ? { photo: parsed.data.photo } : {}),
          ...(parsed.data.bio !== undefined ? { bio: parsed.data.bio } : {}),
        })
        .where(eq(customersTable.id, existing.id));
    } else {
      await db.insert(customersTable).values({
        clerkUserId: session.userId,
        name: session.email ? session.email.split("@")[0] : "Customer",
        phoneE164: session.email ?? "",
        photo: parsed.data.photo ?? null,
        bio: parsed.data.bio ?? null,
        joinedAt: new Date(),
      });
    }
    return ok({ ok: true });
  } catch (e) {
    return unpackError(e);
  }
}
