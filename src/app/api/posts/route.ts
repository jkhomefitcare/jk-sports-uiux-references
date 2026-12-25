import { listPublishedPosts } from "@/db/repo";
import { ok, unpackError } from "@/lib/api-server";

export const dynamic = "force-dynamic";

/* GET /api/posts — public: published news/blog posts */
export async function GET() {
  try {
    const posts = await listPublishedPosts();
    return ok(posts);
  } catch (e) {
    return unpackError(e);
  }
}

