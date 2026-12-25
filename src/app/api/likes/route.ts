import { toggleLike, likeCount, getLikesByVisitor } from "@/db/repo"
import { err, ok, readJson, rateLimit, unpackError } from "@/lib/api-server"

export const dynamic = "force-dynamic"

/* POST /api/likes — toggle a like (visitor-scoped, public) */
export async function POST(request: Request) {
  const body = (await readJson(request)) as { visitorId?: string; targetType?: string; targetId?: string } | null
  const visitorId = body?.visitorId
  const targetType = body?.targetType
  const targetId = body?.targetId
  if (!visitorId || !targetId || (targetType !== "service" && targetType !== "trainer")) {
    return err("validation_error", "visitorId, targetType (service|trainer) and targetId are required")
  }
  if (!await await await rateLimit(`likes:${visitorId}`)) return err("rate_limited", "Too many requests — try again in a minute", 429)
  try {
    const { liked, count } = await toggleLike({ visitorId, targetType, targetId })
    return ok({ ok: true, liked, count })
  } catch (e) {
    return unpackError(e)
  }
}
/* GET /api/likes?visitorId=&targetType=&targetId= — liked state + count */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const visitorId = searchParams.get("visitorId")
  const targetType = searchParams.get("targetType")
  const targetId = searchParams.get("targetId")
  if (!targetType || (targetType !== "service" && targetType !== "trainer") || !targetId) {
    return err("validation_error", "targetType and targetId are required")
  }
  try {
    const count = await likeCount(targetType, targetId)
    const liked = visitorId ? (await getLikesByVisitor(visitorId)).some((l) => l.targetType === targetType && l.targetId === targetId) : false
    return ok({ ok: true, liked, count })
  } catch (e) {
    return unpackError(e)
  }
}

