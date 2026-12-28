import { NextResponse, type NextRequest } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { destinoDeEnlace } from "@/lib/destino";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const dest = destinoDeEnlace(request.nextUrl.searchParams.get("siguiente"));
  if (code) {
    const supabase = await supabaseServer();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(dest, request.url));
  }
  return NextResponse.redirect(new URL("/entrar?error=enlace", request.url));
}
