import { NextResponse } from "next/server";
import {
  createAdminSupabase,
  isSupabaseConfigured,
  verifyAdminHeader,
} from "@/lib/supabase";
import { Ingredient } from "@/lib/types";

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

    const { data: dish, error: dishErr } = await supabase
      .from("dishes")
      .insert({
        category_id: body.category_id || null,
        name: String(body.name || "").trim(),
        description: String(body.description || "").trim(),
        image_url: String(body.image_url || "").trim(),
        tags: Array.isArray(body.tags) ? body.tags : [],
        cook_time: Number(body.cook_time) || 20,
        is_available: body.is_available !== false,
        sort_order: Number(body.sort_order) || 0,
      })
      .select()
      .single();

    if (dishErr) throw dishErr;

    const ingredients: Ingredient[] = Array.isArray(body.ingredients)
      ? body.ingredients
      : [];

    const validIngredients = ingredients
      .filter((ing) => ing.name && ing.name.trim())
      .map((ing) => ({
        dish_id: dish.id,
        name: ing.name.trim(),
        amount:
          ing.amount === null || ing.amount === undefined || Number.isNaN(Number(ing.amount))
            ? null
            : Number(ing.amount),
        unit: (ing.unit || "g").trim(),
        note: (ing.note || "").trim(),
      }));

    if (validIngredients.length > 0) {
      const { error: ingErr } = await supabase
        .from("dish_ingredients")
        .insert(validIngredients);
      if (ingErr) throw ingErr;
    }

    return NextResponse.json({
      dish: { ...dish, ingredients: validIngredients },
    });
  } catch (error) {
    console.error("POST /api/admin/dishes error:", error);
    return NextResponse.json({ error: "新增菜品失败" }, { status: 500 });
  }
}
