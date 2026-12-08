import { NextResponse } from "next/server";
import { createPublicSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { Dish, Ingredient } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      mode: "demo",
      categories: [],
      dishes: [],
    });
  }

  try {
    const supabase = createPublicSupabase();

    const [{ data: categories, error: catErr }, { data: dishes, error: dishErr }] =
      await Promise.all([
        supabase
          .from("categories")
          .select("id, name, icon, sort_order")
          .order("sort_order", { ascending: true })
          .order("created_at", { ascending: true }),
        supabase
          .from("dishes")
          .select(
            "id, category_id, name, description, image_url, tags, cook_time, is_available, sort_order, created_at, dish_ingredients(id, name, amount, unit, note)"
          )
          .order("sort_order", { ascending: true })
          .order("created_at", { ascending: false }),
      ]);

    if (catErr) throw catErr;
    if (dishErr) throw dishErr;

    const formattedDishes: Dish[] = (dishes || []).map((row) => {
      const rawIngredients = (row as { dish_ingredients?: Ingredient[] })
        .dish_ingredients;
      return {
        id: row.id,
        category_id: row.category_id,
        name: row.name,
        description: row.description || "",
        image_url: row.image_url || "",
        tags: Array.isArray(row.tags) ? row.tags : [],
        cook_time: row.cook_time ?? 20,
        is_available: row.is_available ?? true,
        sort_order: row.sort_order ?? 0,
        created_at: row.created_at,
        ingredients: (rawIngredients || []).map((ing) => ({
          id: ing.id,
          name: ing.name,
          amount: ing.amount !== null ? Number(ing.amount) : null,
          unit: ing.unit || "g",
          note: ing.note || "",
        })),
      };
    });

    return NextResponse.json({
      mode: "supabase",
      categories: categories || [],
      dishes: formattedDishes,
    });
  } catch (error) {
    console.error("GET /api/menu error:", error);
    return NextResponse.json(
      { error: "读取菜单失败，请检查 Supabase 数据库表是否已初始化。" },
      { status: 500 }
    );
  }
}
