import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "./auth.config";

const { auth } = NextAuth(authConfig);

const ROLE_AREAS: Record<string, string> = { "/student": "student", "/employer": "employer", "/admin": "admin" };
const SIGNED_IN_ONLY = ["/notifications", "/settings", "/onboarding", "/dashboard"];
const AUTH_PAGES = ["/login", "/register", "/es/registro"];

export default auth((req) => {
  const { pathname, search } = req.nextUrl;
  const user = req.auth?.user;

  if (AUTH_PAGES.some((p) => pathname.startsWith(p)) && user) {
    return NextResponse.redirect(new URL("/dashboard", req.nextUrl));
  }

  const area = Object.keys(ROLE_AREAS).find((p) => pathname === p || pathname.startsWith(p + "/"));
  const needsAuth = area || SIGNED_IN_ONLY.some((p) => pathname.startsWith(p)) || pathname.match(/^\/internships\/[^/]+\/apply/);

  if (needsAuth && !user) {
    const url = new URL("/login", req.nextUrl);
    url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }

  if (user && !user.role && pathname !== "/onboarding" && needsAuth) {
    return NextResponse.redirect(new URL("/onboarding", req.nextUrl));
  }

  if (area && user?.role !== ROLE_AREAS[area]) {
    return NextResponse.redirect(new URL("/dashboard", req.nextUrl));
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|brand|favicon.ico|manifest.webmanifest|.*\\.(?:png|jpg|svg|ico|webp|txt|xml)$).*)"],
};
