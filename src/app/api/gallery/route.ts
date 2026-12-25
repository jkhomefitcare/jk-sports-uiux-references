import { createGalleryItem, listGallery } from "@/db/repo";
import { err, ok, readJson, requireApiRole, unpackError ,  requireRoleGate } from "@/lib/api-server";

export const dynamic = "force-dynamic";

/* GET /api/gallery — public: list published gallery photos */
export async function GET() {
  try {
    const items = await listGallery();
    return ok(items);
  } catch (e) {
    return unpackError(e);
  }
}

/* POST /api/gallery — owner publishes a photo */
export async function POST(request: Request) {
  const gate = await requireRoleGate("owner");
  if (gate.response) return gate.response;
  const body = await readJson(request);
  const src = (body as { src?: unknown })?.src;
  const caption = (body as { caption?: unknown })?.caption;
  if (typeof src !== "string" || (!src.startsWith("data:image/") && !(src.startsWith("https://") && src.includes("/storage/v1/object/public/"))) || src.length > 3_000_000) {
    return err("validation_error", "A valid image data URL or public storage URL is required");
  }
  try {
    const item = await createGalleryItem({ src, caption: typeof caption === "string" ? caption : undefined });
    return ok(item, 201);
  } catch (e) {
    return unpackError(e);
  }
}

