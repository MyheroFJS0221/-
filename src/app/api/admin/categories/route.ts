import { NextResponse } from "next/server";
import {
  createAdminSupabase,
  isSupabaseConfigured,
  verifyAdminHeader,
} from "@/lib/supabase";

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "本地模式无需调用" }, { status: 400 });
  }
  if (!verifyAdminHeader(request)) {
    return NextResponse.json({ error: "大厨口令不正确" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const supabase = createAdminSupabase();
    const { data, error } = await supabase
      .from("categories")
      .insert({
        name: String(body.name || "").trim(),
        icon: String(body.icon || "🍱").trim(),
        sort_order: Number(body.sort_order) || 10,
      })
      .select()
      .single();
    if (error) throw error;
    return NextResponse.json({ category: data });
  } catch (error) {
    console.error("POST /api/admin/categories error:", error);
    return NextResponse.json({ error: "新增分类失败" }, { status: 500 });
  }
}
