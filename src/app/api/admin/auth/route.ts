import { NextResponse } from "next/server";
import { getAdminPasscode, isSupabaseConfigured } from "@/lib/supabase";

export async function POST(request: Request) {
  try {
    const { passcode } = await request.json();
    const expected = getAdminPasscode();
    const valid = String(passcode || "") === expected;
    return NextResponse.json({
      valid,
      mode: isSupabaseConfigured() ? "supabase" : "demo",
    });
  } catch {
    return NextResponse.json({ valid: false }, { status: 400 });
  }
}
