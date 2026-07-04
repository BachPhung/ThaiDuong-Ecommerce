import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { ADMIN_COOKIE_NAME, verifySessionToken } from "@/lib/adminAuth";
import { slugify } from "@/lib/slug";

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // --- Admin auth (protect /admin, allow the login page) ---
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    if (pathname === "/admin/login") {
      return NextResponse.next();
    }
    const token = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
    let isValid = false;
    try {
      isValid = await verifySessionToken(token);
    } catch {
      isValid = false;
    }
    if (!isValid) {
      const loginUrl = req.nextUrl.clone();
      loginUrl.pathname = "/admin/login";
      loginUrl.search = "";
      if (pathname !== "/admin") {
        loginUrl.searchParams.set("from", pathname);
      }
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next();
  }

  // --- Canonicalize legacy diacritic product URLs to their ASCII slug (308) ---
  // Product slugs were migrated to ASCII; old indexed/shared URLs with
  // Vietnamese diacritics are permanently redirected so no link 404s and the
  // detail page always hits the fast .eq(slug) path. slugify is idempotent, so
  // ASCII routes (/list, /du-an, /doi-tac, /lien-he, product pages, …) map to
  // themselves and are never redirected — and there is no redirect loop.
  let decoded = pathname;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    // Malformed encoding — leave as-is; slugify comparison below just skips it.
  }
  const segment = decoded.replace(/^\/+/, "");
  // Single-segment product detail only (skip "/", nested paths, etc.).
  if (segment && !segment.includes("/")) {
    const ascii = slugify(segment);
    if (ascii && ascii !== segment) {
      const url = req.nextUrl.clone();
      url.pathname = `/${ascii}`;
      url.search = req.nextUrl.search;
      return NextResponse.redirect(url, 308);
    }
  }

  return NextResponse.next();
}

export const config = {
  // Run on all routes except Next internals and static asset files.
  matcher: [
    "/((?!_next/|.*\\.(?:png|jpg|jpeg|gif|svg|ico|webp|css|js|txt|xml|map|woff2?)$).*)",
  ],
};
