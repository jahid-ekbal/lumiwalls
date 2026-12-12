import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

const PUBLIC_ROUTES = ["/", "/sign-up", "/forgot-password"];

const isSafeInternalTarget = (target: string): boolean => {
  if (!target || target === "/") return false;
  if (/[\u0000-\u001F\u007F\\]/.test(target)) return false;
  if (!target.startsWith("/") || target.startsWith("//")) return false;
  if (target.startsWith("/api")) return false;
  try {
    return (
      new URL(target, "https://lumiwalls.invalid").origin ===
      "https://lumiwalls.invalid"
    );
  } catch {
    return false;
  }
};

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (pathname.startsWith("/api/")) {
    return NextResponse.next();
  }

  const isPublicRoute = PUBLIC_ROUTES.some((route) => pathname === route);

  const sessionCookie =
    request.cookies.get("cit.session_token")?.value ??
    request.cookies.get("__Secure-cit.session_token")?.value;

  const hasCookie = Boolean(sessionCookie);

  if (!hasCookie && !isPublicRoute) {
    const signInUrl = new URL("/", request.url);
    const target = `${pathname}${search}`;
    if (isSafeInternalTarget(target)) {
      signInUrl.searchParams.set("callbackUrl", target);
    }
    return NextResponse.redirect(signInUrl);
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-pathname", pathname);

  return NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif)$).*)",
  ],
};
