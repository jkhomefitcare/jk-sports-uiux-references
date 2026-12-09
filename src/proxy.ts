import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { resolveRole } from "@/lib/roles";

export default async function proxy(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value;
        },
        set(name: string, value: string, options: CookieOptions) {
          response.cookies.set({ name, value, ...options });
        },
        remove(name: string, options: CookieOptions) {
          response.cookies.set({ name, value: "", ...options });
        },
      },
    }
  );

  const { data: { user } } = await supabase.auth.getUser();
  const path = request.nextUrl.pathname;
  const isApi = path.startsWith("/api/");

  const requireRole = (role: string): NextResponse | null => {
    if (!user) {
      if (isApi) {
        return NextResponse.json({ error: { code: "unauthorized", message: "Login required" } }, { status: 401 });
      }
      return NextResponse.redirect(new URL("/sign-in", request.url));
    }
    const actualRole = resolveRole({ email: user.email, role: user.user_metadata?.role });
    if (actualRole !== role) {
      if (isApi) {
        return NextResponse.json({ error: { code: "forbidden", message: "Forbidden" } }, { status: 403 });
      }
      return new NextResponse("Forbidden", { status: 403 });
    }
    return null;
  };

  // Owner-only: /admin UI + /api/admin/*
  if (path.startsWith("/admin") || path.startsWith("/api/admin")) {
    const denied = requireRole("owner");
    if (denied) return denied;
  }

  // Trainer-only: /trainer UI + /api/trainer/*
  if (path.startsWith("/trainer") || path.startsWith("/api/trainer")) {
    const denied = requireRole("trainer");
    if (denied) return denied;
  }

  // Customer dashboard: any signed-in user (owner/trainer/customer)
  if (path.startsWith("/dashboard")) {
    if (!user) {
      return NextResponse.redirect(new URL("/sign-in", request.url));
    }
  }

  return response;
}

export const config = {
  matcher: ["/((?!.+\\.[\\w]+$|_next|ingest(?:/|$)).*)", "/", "/(api|trpc)(.*)"],
};
