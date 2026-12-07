import { createPost, listPosts } from "@/db/repo";
import { err, ok, readJson, requireApiRole, unpackError } from "@/lib/api-server";
import { z } from "zod";

const postSchema = z.object({
  title: z.string().min(1).max(160),
  tag: z.string().max(60).optional(),
  excerpt: z.string().max(400).optional(),
  body: z.string().max(20000).optional(),
  imageUrl: z.string().max(2000).optional(),
  published: z.boolean().optional(),
});

export const dynamic = "force-dynamic";

/* GET /api/admin/posts — all posts (owner) */
export async function GET() {
  if (!(await requireApiRole("owner"))) return err("unauthorized", "Owner login required", 401);
  try {
    return ok(await listPosts());
  } catch (e) {
    return unpackError(e);
  }
}

/* POST /api/admin/posts — create a post */
export async function POST(request: Request) {
  if (!(await requireApiRole("owner"))) return err("unauthorized", "Owner login required", 401);
  const parsed = postSchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", parsed.error.issues[0]?.message ?? "Invalid post");
  try {
    const post = await createPost(parsed.data);
    return ok(post, 201);
  } catch (e) {
    return unpackError(e);
  }
}
