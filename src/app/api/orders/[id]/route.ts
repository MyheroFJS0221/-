import { NextResponse } from "next/server";
import {
  createAdminSupabase,
  isSupabaseConfigured,
  verifyAdminHeader,
} from "@/lib/supabase";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "本地模式无需调用" }, { status: 400 });
  }
  if (!verifyAdminHeader(request)) {
    return NextResponse.json({ error: "大厨口令不正确" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const { status } = await request.json();
    const supabase = createAdminSupabase();
    const { error } = await supabase
      .from("orders")
      .update({ status })
      .eq("id", id);
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("PATCH /api/orders/[id] error:", error);
    return NextResponse.json({ error: "更新订单状态失败" }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "本地模式无需调用" }, { status: 400 });
  }
  if (!verifyAdminHeader(request)) {
    return NextResponse.json({ error: "大厨口令不正确" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const supabase = createAdminSupabase();
    const { error } = await supabase.from("orders").delete().eq("id", id);
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/orders/[id] error:", error);
    return NextResponse.json({ error: "删除订单失败" }, { status: 500 });
  }
}
