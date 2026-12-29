import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

// Revisión optimista: renueva la sesión y manda a /entrar si no hay usuario.
// La autorización real vive en el servidor (layouts) y en la base (RLS + funciones).
export async function proxy(request: NextRequest) {
  // Ruta pedida (con su ?…): la usa requireClient para no perder lo que alguien contestó en la portada.
  const ruta = request.nextUrl.pathname + request.nextUrl.search;
  const conRuta = () => {
    const h = new Headers(request.headers);
    h.set("x-ruta", ruta);
    return { headers: h };
  };
  let response = NextResponse.next({ request: conRuta() });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return response;

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request: conRuta() });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims?.sub);
  const path = request.nextUrl.pathname;

  if (!signedIn && (path.startsWith("/app") || path.startsWith("/admin"))) {
    const to = request.nextUrl.clone();
    to.pathname = "/entrar";
    to.search = `?siguiente=${encodeURIComponent(path + request.nextUrl.search)}`;
    return NextResponse.redirect(to);
  }
  return response;
}

export const config = {
  matcher: ["/app/:path*", "/admin/:path*", "/entrar/:path*"],
};
