import { NextResponse } from "next/server";
import {
  createAdminSupabase,
  isSupabaseConfigured,
  verifyAdminHeader,
} from "@/lib/supabase";
import { Order, OrderItem } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ mode: "demo", orders: [] });
  }

  if (!verifyAdminHeader(request)) {
    return NextResponse.json({ error: "大厨口令不正确" }, { status: 401 });
  }

  try {
    const supabase = createAdminSupabase();
    const { data, error } = await supabase
      .from("orders")
      .select(
        "id, guest_name, diners_count, meal_date, note, status, created_at, order_items(id, dish_id, dish_name, dish_image, quantity, ingredients_snapshot)"
      )
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) throw error;

    const orders: Order[] = (data || []).map((row) => ({
      id: row.id,
      guest_name: row.guest_name,
      diners_count: row.diners_count,
      meal_date: row.meal_date || "",
      note: row.note || "",
      status: row.status,
      created_at: row.created_at,
      items: ((row as { order_items?: OrderItem[] }).order_items || []).map(
        (item) => ({
          id: item.id,
          dish_id: item.dish_id,
          dish_name: item.dish_name,
          dish_image: item.dish_image || "",
          quantity: item.quantity,
          ingredients_snapshot: Array.isArray(item.ingredients_snapshot)
            ? item.ingredients_snapshot
            : [],
        })
      ),
    }));

    return NextResponse.json({ mode: "supabase", orders });
  } catch (error) {
    console.error("GET /api/orders error:", error);
    return NextResponse.json({ error: "读取订单失败" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "当前为本地演示模式" }, { status: 400 });
  }

  try {
    const body = await request.json();
    const { guest_name, diners_count, meal_date, note, items } = body;

    if (!guest_name || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: "请填写你的昵称并至少选择一道菜哦" },
        { status: 400 }
      );
    }

    const supabase = createAdminSupabase();
    const { data: order, error: orderErr } = await supabase
      .from("orders")
      .insert({
        guest_name: String(guest_name).trim(),
        diners_count: Math.max(1, Number(diners_count) || 2),
        meal_date: String(meal_date || "").trim(),
        note: String(note || "").trim(),
        status: "pending",
      })
      .select()
      .single();

    if (orderErr) throw orderErr;

    const orderItemsPayload = items.map((item: OrderItem) => ({
      order_id: order.id,
      dish_id: item.dish_id || null,
      dish_name: item.dish_name,
      dish_image: item.dish_image || "",
      quantity: Math.max(1, Number(item.quantity) || 1),
      ingredients_snapshot: Array.isArray(item.ingredients_snapshot)
        ? item.ingredients_snapshot
        : [],
    }));

    const { error: itemsErr } = await supabase
      .from("order_items")
      .insert(orderItemsPayload);

    if (itemsErr) throw itemsErr;

    return NextResponse.json({ order: { ...order, items: orderItemsPayload } });
  } catch (error) {
    console.error("POST /api/orders error:", error);
    return NextResponse.json({ error: "提交点菜失败，请稍后重试" }, { status: 500 });
  }
}
