import { NextResponse, type NextRequest } from "next/server";

const PUBLIC_PATHS = ["/login"];

type SessionUser = { role?: string };

/** Cookie user disimpan sebagai JSON ter-encode; terima 1x/2x encoding. */
function parseUser(raw?: string): SessionUser | null {
  if (!raw) return null;
  let value = raw;
  for (let i = 0; i < 3; i += 1) {
    try {
      const parsed = JSON.parse(value);
      if (parsed && typeof parsed === "object") return parsed as SessionUser;
    } catch {
      // coba decode berikutnya
    }
    try {
      value = decodeURIComponent(value);
    } catch {
      return null;
    }
  }
  return null;
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const token = req.cookies.get("konser_token")?.value;
  const role = parseUser(req.cookies.get("konser_user")?.value)?.role;

  const isPublic =
    pathname === "/" ||
    PUBLIC_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));

  if (!token && !isPublic) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  if (token && role) {
    const home = role === "organizer" ? "/organizer" : role === "admin" ? "/admin" : "/login";

    // Sudah login: arahkan halaman pembuka ke panel sesuai role.
    if (pathname === "/" || pathname === "/login") {
      const url = req.nextUrl.clone();
      url.pathname = home;
      url.search = "";
      return NextResponse.redirect(url);
    }

    // Cegah organizer membuka panel admin dan sebaliknya.
    if (role === "organizer" && pathname.startsWith("/admin")) {
      const url = req.nextUrl.clone();
      url.pathname = "/organizer";
      url.search = "";
      return NextResponse.redirect(url);
    }
    if (role === "admin" && pathname.startsWith("/organizer")) {
      const url = req.nextUrl.clone();
      url.pathname = "/admin";
      url.search = "";
      return NextResponse.redirect(url);
    }
    if (role === "customer" && !isPublic) {
      const url = req.nextUrl.clone();
      url.pathname = "/login";
      url.search = "";
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\.png$).*)"],
};
