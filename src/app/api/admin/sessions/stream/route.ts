import { getLiveSessions } from "@/db/repo";
import { err, ok, requireRoleGate, unpackError } from "@/lib/api-server";

export const dynamic = "force-dynamic";

/* GET /api/admin/sessions/stream — Server-Sent Events for the admin live board.
 * Emits the full live-session payload whenever a client connects, then keeps
 * the connection open so the admin UI can poll-lessly refresh on demand
 * (the client re-requests on reconnect). */
export async function GET(_request: Request) {
  const gate = await requireRoleGate("owner");
  if (gate.response) return gate.response;

  let sessions: Awaited<ReturnType<typeof getLiveSessions>> = [];
  try {
    sessions = await getLiveSessions();
  } catch (e) {
    return unpackError(e);
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    start(controller) {
      const send = (data: unknown) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
      };
      send({ sessions });

      // Heartbeat every 30s to keep the connection alive.
      const hb = setInterval(() => send({ type: "hb", at: Date.now() }), 30000);

      return () => clearInterval(hb);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      "Connection": "keep-alive",
    },
  });
}

