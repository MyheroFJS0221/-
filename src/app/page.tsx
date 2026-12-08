"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ChefHat,
  Clock,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  UtensilsCrossed,
  X,
  Check,
  Copy,
  ChevronRight,
} from "lucide-react";
import { fetchMenu, submitOrder } from "@/lib/store";
import { formatIngredient } from "@/lib/shopping-list";
import { CartItem, Category, Dish, Order } from "@/lib/types";

const KITCHEN_NAME = process.env.NEXT_PUBLIC_KITCHEN_NAME || "小家食堂";
const KITCHEN_SUBTITLE =
  process.env.NEXT_PUBLIC_KITCHEN_SUBTITLE ||
  "今天想吃点什么呀 · 欢迎来我家蹭饭";

function getTodayStamp() {
  const now = new Date();
  const months = [
    "JAN",
    "FEB",
    "MAR",
    "APR",
    "MAY",
    "JUN",
    "JUL",
    "AUG",
    "SEP",
    "OCT",
    "NOV",
    "DEC",
  ];
  const weeks = ["日", "一", "二", "三", "四", "五", "六"];
  return {
    month: months[now.getMonth()],
    day: String(now.getDate()).padStart(2, "0"),
    week: `周${weeks[now.getDay()]}`,
  };
}

export default function MenuPage() {
  const [mode, setMode] = useState<"supabase" | "demo">("demo");
  const [categories, setCategories] = useState<Category[]>([]);
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [activeCatId, setActiveCatId] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [cart, setCart] = useState<Record<string, CartItem>>({});
  const [selectedDish, setSelectedDish] = useState<Dish | null>(null);
  const [cartOpen, setCartOpen] = useState(false);

  // 下单表单
  const [guestName, setGuestName] = useState("");
  const [dinersCount, setDinersCount] = useState<string>("2");
  const [mealDate, setMealDate] = useState("今晚 18:30");
  const [orderNote, setOrderNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedOrder, setSubmittedOrder] = useState<Order | null>(null);
  const [copiedReceipt, setCopiedReceipt] = useState(false);

  const today = useMemo(() => getTodayStamp(), []);

  useEffect(() => {
    let active = true;
    fetchMenu()
      .then((data) => {
        if (!active) return;
        setMode(data.mode);
        setCategories(data.categories);
        setDishes(data.dishes.filter((d) => d.is_available !== false));
        if (data.categories.length > 0) {
          setActiveCatId("all");
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "加载菜单失败");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredDishes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return dishes.filter((dish) => {
      const matchCat =
        activeCatId === "all" || dish.category_id === activeCatId;
      if (!matchCat) return false;
      if (!q) return true;
      return (
        dish.name.toLowerCase().includes(q) ||
        dish.description.toLowerCase().includes(q) ||
        dish.tags.some((t) => t.toLowerCase().includes(q)) ||
        dish.ingredients.some((i) => i.name.toLowerCase().includes(q))
      );
    });
  }, [dishes, activeCatId, searchQuery]);

  const dishCountByCategory = useMemo(() => {
    const map: Record<string, number> = { all: dishes.length };
    for (const d of dishes) {
      if (d.category_id) {
        map[d.category_id] = (map[d.category_id] || 0) + 1;
      }
    }
    return map;
  }, [dishes]);

  const cartItems = useMemo(() => Object.values(cart), [cart]);
  const totalCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );

  const updateCart = (dish: Dish, delta: number) => {
    setCart((prev) => {
      const current = prev[dish.id];
      const nextQty = (current?.quantity || 0) + delta;
      if (nextQty <= 0) {
        const copy = { ...prev };
        delete copy[dish.id];
        return copy;
      }
      return {
        ...prev,
        [dish.id]: { dish, quantity: nextQty },
      };
    });
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestName.trim()) {
      alert("请告诉大厨你是哪位朋友呀～");
      return;
    }
    if (cartItems.length === 0) return;

    const parsedDiners = Number(dinersCount);

    setSubmitting(true);
    try {
      const created = await submitOrder(mode, {
        guest_name: guestName.trim(),
        diners_count:
          Number.isFinite(parsedDiners) && parsedDiners >= 1
            ? Math.round(parsedDiners)
            : 2,
        meal_date: mealDate.trim(),
        note: orderNote.trim(),
        items: cartItems.map((ci) => ({
          dish_id: ci.dish.id,
          dish_name: ci.dish.name,
          dish_image: ci.dish.image_url,
          quantity: ci.quantity,
          ingredients_snapshot: ci.dish.ingredients || [],
        })),
      });
      setSubmittedOrder(created);
      setCart({});
      setCartOpen(false);
    } catch (err) {
      alert(err instanceof Error ? err.message : "提交失败，请重试");
    } finally {
      setSubmitting(false);
    }
  };

  const copyReceiptText = () => {
    if (!submittedOrder) return;
    const lines = [
      `🍱 【${KITCHEN_NAME} · 点菜回执】`,
      `点菜人：${submittedOrder.guest_name}（${submittedOrder.diners_count}人）`,
      submittedOrder.meal_date ? `约饭时间：${submittedOrder.meal_date}` : "",
      `本次点单：`,
      ...submittedOrder.items.map(
        (it, idx) =>
          `  ${idx + 1}. ${it.dish_name}${it.quantity > 1 ? ` × ${it.quantity}` : ""}`
      ),
      submittedOrder.note ? `备注：${submittedOrder.note}` : "",
    ].filter(Boolean);
    navigator.clipboard?.writeText(lines.join("\n"));
    setCopiedReceipt(true);
    setTimeout(() => setCopiedReceipt(false), 2000);
  };

  const getCategoryName = (catId: string | null) =>
    categories.find((c) => c.id === catId)?.name || "私房特供";

  return (
    <div className="journal-paper min-h-dvh flex flex-col">
      {/* 居中手账本容器：手机满屏，电脑端居中如精装手账 */}
      <div className="w-full max-w-3xl mx-auto flex-1 flex flex-col pb-44">
        {/* 顶部手账封面页眉 */}
        <header className="px-4 pt-4 pb-3 sticky top-0 z-30 bg-[#f8f4ec]/95 backdrop-blur-sm border-b border-[#e6dac6]">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              {/* 日式手账日期贴纸 */}
              <div className="w-12 h-13 rounded-lg bg-[#fffdf9] border border-[#dfd0b8] shadow-[1px_2px_0_rgba(145,121,91,0.14)] flex flex-col items-center justify-center shrink-0">
                <span className="text-[10px] tracking-widest text-[#c85a3f] font-semibold leading-none">
                  {today.month}
                </span>
                <span className="font-journal text-lg font-bold text-[#3d3127] leading-tight">
                  {today.day}
                </span>
                <span className="text-[9px] text-[#8d7c69] leading-none">
                  {today.week}
                </span>
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <h1 className="font-journal text-xl sm:text-2xl font-bold tracking-wide text-[#3d3127]">
                    {KITCHEN_NAME}
                  </h1>
                  <span className="hanko-stamp text-[10px] px-1.5 py-0.5 rounded-[3px] font-journal font-bold leading-none select-none">
                    私房菜谱
                  </span>
                </div>
                <p className="text-xs text-[#7e6e5d] mt-1">{KITCHEN_SUBTITLE}</p>
              </div>
            </div>

            <Link
              href="/admin"
              className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#fffdf9] border border-[#decfae] text-xs font-medium text-[#5c4b3b] hover:bg-[#f3e8d4] active:scale-95 transition shadow-[1px_2px_0_rgba(145,121,91,0.12)]"
            >
              <ChefHat className="w-3.5 h-3.5 text-[#c85a3f]" />
              <span>大厨后台</span>
            </Link>
          </div>

          {/* 体验模式温和提示条 */}
          {!loading && !error && mode === "demo" && (
            <div className="mt-2.5 px-3 py-1.5 rounded-lg bg-[#f3e2b3]/55 border border-[#e3cd93] flex items-center justify-between gap-2 text-[11px] text-[#6d5634]">
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 shrink-0 text-[#b5812a]" />
                <span>
                  本地手账体验模式（可正常试玩点菜与上传，配置 Supabase 后自动云端同步）
                </span>
              </span>
            </div>
          )}

          {/* 搜索便签框 */}
          <div className="mt-3 relative">
            <Search className="w-4 h-4 text-[#a69583] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜菜名、口味（如微辣）或食材（如牛肉）..."
              className="w-full pl-9 pr-8 py-2 rounded-xl bg-[#fffdf9] border border-[#e2d4be] text-sm text-[#3d3127] placeholder:text-[#b2a28f] focus:outline-none focus:border-[#c85a3f]/60 shadow-[inset_0_1px_2px_rgba(0,0,0,0.02)]"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#9b8a77] hover:text-[#3d3127]"
                aria-label="清空搜索"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </header>

        {/* 主体区域：左侧手账书签分类 + 右侧菜品拍立得卡片 */}
        {loading ? (
          <div className="flex-1 flex flex-col items-center justify-center py-24 text-[#8d7c69] gap-3">
            <UtensilsCrossed className="w-8 h-8 animate-pulse text-[#c85a3f]" />
            <p className="font-journal text-sm tracking-widest">
              正在翻开今日菜谱手账...
            </p>
          </div>
        ) : error ? (
          <div className="m-4 p-6 journal-card rounded-2xl text-center space-y-2">
            <p className="font-journal text-base text-[#c85a3f]">{error}</p>
            <p className="text-xs text-[#7e6e5d]">
              如果是首次连接 Supabase，请先在 SQL Editor 中运行 supabase/schema.sql
            </p>
          </div>
        ) : (
          <div className="flex-1 flex items-start">
            {/* 左侧分类书签栏 */}
            <aside className="w-[88px] sm:w-[116px] shrink-0 sticky top-[134px] max-h-[calc(100dvh-210px)] overflow-y-auto no-scrollbar py-3 pl-2 pr-1.5 space-y-1.5">
              <button
                onClick={() => setActiveCatId("all")}
                className={`w-full text-left px-2.5 py-2.5 rounded-xl transition flex flex-col items-center sm:items-start gap-0.5 border ${
                  activeCatId === "all"
                    ? "bg-[#fffdf9] border-[#d6bfa0] text-[#c85a3f] shadow-[2px_2px_0_rgba(200,90,63,0.16)] font-semibold"
                    : "bg-transparent border-transparent text-[#7a6a58] hover:bg-[#efe6d5]/60"
                }`}
              >
                <span className="text-base leading-none">📖</span>
                <span className="text-xs leading-tight mt-0.5 text-center sm:text-left">
                  全部菜品
                </span>
                <span className="text-[10px] text-[#a69583]">
                  {dishCountByCategory.all || 0} 道
                </span>
              </button>

              {categories.map((cat) => {
                const isActive = activeCatId === cat.id;
                const count = dishCountByCategory[cat.id] || 0;
                return (
                  <button
                    key={cat.id}
                    onClick={() => setActiveCatId(cat.id)}
                    className={`w-full text-left px-2.5 py-2.5 rounded-xl transition flex flex-col items-center sm:items-start gap-0.5 border ${
                      isActive
                        ? "bg-[#fffdf9] border-[#d6bfa0] text-[#c85a3f] shadow-[2px_2px_0_rgba(200,90,63,0.16)] font-semibold"
                        : "bg-transparent border-transparent text-[#7a6a58] hover:bg-[#efe6d5]/60"
                    }`}
                  >
                    <span className="text-base leading-none">{cat.icon}</span>
                    <span className="text-xs leading-tight mt-0.5 text-center sm:text-left">
                      {cat.name}
                    </span>
                    <span className="text-[10px] text-[#a69583]">
                      {count} 道
                    </span>
                  </button>
                );
              })}
            </aside>

            {/* 右侧菜品卡片列表 */}
            <main className="flex-1 min-w-0 py-3 pr-3 pl-2 space-y-3">
              {/* 当前分类小标题 */}
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-4 rounded-full bg-[#c85a3f]" />
                  <h2 className="font-journal text-base font-bold text-[#3d3127]">
                    {activeCatId === "all"
                      ? "全部拿手好菜"
                      : getCategoryName(activeCatId)}
                  </h2>
                </div>
                <span className="text-[11px] text-[#9b8a77]">
                  共 {filteredDishes.length} 道
                </span>
              </div>

              {filteredDishes.length === 0 ? (
                <div className="journal-card rounded-2xl p-8 text-center space-y-2">
                  <p className="text-2xl">🍽️</p>
                  <p className="font-journal text-sm text-[#6d5d4d]">
                    这一页还没有菜品记录呢
                  </p>
                  <p className="text-xs text-[#a69583]">
                    换个分类看看，或者让大厨去后台上新菜吧
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {filteredDishes.map((dish) => {
                    const qty = cart[dish.id]?.quantity || 0;
                    return (
                      <article
                        key={dish.id}
                        className="journal-card rounded-2xl p-2.5 flex sm:flex-col gap-3 hover:border-[#d5bea0] transition"
                      >
                        {/* 拍立得风格菜品图片 */}
                        <button
                          type="button"
                          onClick={() => setSelectedDish(dish)}
                          className="polaroid-frame rounded-xl w-24 h-24 sm:w-full sm:h-40 shrink-0 overflow-hidden relative group text-left"
                        >
                          {dish.image_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={dish.image_url}
                              alt={dish.name}
                              className="w-full h-full object-cover rounded-lg group-hover:scale-105 transition duration-300"
                            />
                          ) : (
                            <div className="w-full h-full rounded-lg bg-[#f3eadb] flex items-center justify-center text-3xl">
                              🍱
                            </div>
                          )}
                          <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded bg-[#3d3127]/70 backdrop-blur-[2px] text-[10px] text-[#fffdf9] flex items-center gap-0.5">
                            <Clock className="w-2.5 h-2.5" />
                            {dish.cook_time}分钟
                          </span>
                        </button>

                        {/* 菜品信息 */}
                        <div className="flex-1 min-w-0 flex flex-col justify-between">
                          <div>
                            <button
                              type="button"
                              onClick={() => setSelectedDish(dish)}
                              className="text-left w-full"
                            >
                              <h3 className="font-journal text-[15px] font-bold text-[#3d3127] leading-snug line-clamp-1">
                                {dish.name}
                              </h3>
                              {dish.description && (
                                <p className="text-xs text-[#7e6e5d] mt-1 line-clamp-2 leading-relaxed">
                                  {dish.description}
                                </p>
                              )}
                            </button>

                            {/* 标签贴纸 */}
                            {dish.tags.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-1.5">
                                {dish.tags.slice(0, 3).map((tag) => (
                                  <span
                                    key={tag}
                                    className={`text-[10px] px-1.5 py-0.5 rounded-md border ${
                                      tag.includes("招牌") || tag.includes("辣")
                                        ? "bg-[#f7e4de] border-[#ecc9be] text-[#b44b31]"
                                        : "bg-[#e6efe2] border-[#cde0c6] text-[#4b6b45]"
                                    }`}
                                  >
                                    {tag}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>

                          {/* 底部食材数提示 + 点菜加减 */}
                          <div className="flex items-center justify-between gap-2 mt-2.5 pt-1.5 border-t border-dashed border-[#ece2d0]">
                            <button
                              type="button"
                              onClick={() => setSelectedDish(dish)}
                              className="text-[11px] text-[#8f7e6a] hover:text-[#c85a3f] inline-flex items-center gap-0.5"
                            >
                              <span>{dish.ingredients.length}种食材</span>
                              <ChevronRight className="w-3 h-3" />
                            </button>

                            <div className="flex items-center gap-2">
                              {qty > 0 && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => updateCart(dish, -1)}
                                    className="w-7 h-7 rounded-full border border-[#d9c7ad] bg-[#fffdf9] text-[#5c4b3b] flex items-center justify-center active:scale-90 transition"
                                    aria-label="减少一份"
                                  >
                                    <Minus className="w-3.5 h-3.5" />
                                  </button>
                                  <span className="text-sm font-bold text-[#3d3127] min-w-[16px] text-center">
                                    {qty}
                                  </span>
                                </>
                              )}
                              <button
                                type="button"
                                onClick={() => updateCart(dish, 1)}
                                className="w-7 h-7 rounded-full bg-[#c85a3f] text-[#fffdf9] shadow-[0_2px_4px_rgba(200,90,63,0.3)] flex items-center justify-center active:scale-90 transition"
                                aria-label="点这道菜"
                              >
                                <Plus className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </main>
          </div>
        )}
      </div>

      {/* 底部悬浮点菜袋 */}
      {totalCount > 0 && (
        <div className="fixed bottom-0 inset-x-0 z-40 px-4 safe-bottom pointer-events-none">
          <div className="max-w-xl mx-auto pointer-events-auto">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="w-full rounded-2xl bg-[#3d3127] text-[#fffdf9] px-4 py-3 shadow-[0_8px_24px_rgba(61,49,39,0.28)] border border-[#5a4a3c] flex items-center justify-between gap-3 active:scale-[0.99] transition"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative shrink-0">
                  <div className="w-10 h-10 rounded-xl bg-[#c85a3f] flex items-center justify-center">
                    <ShoppingBag className="w-5 h-5 text-white" />
                  </div>
                  <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-[#f3e2b3] text-[#3d3127] text-xs font-bold flex items-center justify-center border border-[#3d3127]">
                    {totalCount}
                  </span>
                </div>
                <div className="text-left min-w-0">
                  <p className="font-journal text-sm font-bold leading-tight">
                    已选 {totalCount} 道想吃的菜
                  </p>
                  <p className="text-[11px] text-[#d5c6b3] truncate mt-0.5">
                    {cartItems.map((i) => i.dish.name).join("、")}
                  </p>
                </div>
              </div>
              <span className="shrink-0 px-3.5 py-1.5 rounded-xl bg-[#f3e2b3] text-[#3d3127] text-xs font-bold">
                去下单
              </span>
            </button>
          </div>
        </div>
      )}

      {/* 菜品手账详情弹窗（查看完整大图 + 食材重量便签） */}
      {selectedDish && (
        <div
          className="fixed inset-0 z-50 bg-[#2c2219]/45 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setSelectedDish(null)}
        >
          <div
            className="washi-tape bg-[#fffdf9] w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl border border-[#e3d5be] shadow-2xl max-h-[88dvh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative h-56 sm:h-60 bg-[#f3eadb] shrink-0">
              {selectedDish.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={selectedDish.image_url}
                  alt={selectedDish.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-5xl">
                  🍱
                </div>
              )}
              <button
                type="button"
                onClick={() => setSelectedDish(null)}
                className="absolute top-3 right-3 w-8 h-8 rounded-full bg-[#3d3127]/65 text-white flex items-center justify-center backdrop-blur-sm"
                aria-label="关闭"
              >
                <X className="w-4 h-4" />
              </button>
              <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-full bg-[#fffdf9]/90 text-[#5c4b3b] text-xs font-medium border border-[#e6dac6]">
                {getCategoryName(selectedDish.category_id)} · 约{" "}
                {selectedDish.cook_time} 分钟
              </span>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              <div>
                <h3 className="font-journal text-xl font-bold text-[#3d3127]">
                  {selectedDish.name}
                </h3>
                {selectedDish.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {selectedDish.tags.map((tag) => (
                      <span
                        key={tag}
                        className="text-[11px] px-2 py-0.5 rounded-md bg-[#f5ede0] text-[#6d5946] border border-[#e5d7c1]"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
                {selectedDish.description && (
                  <p className="text-sm text-[#6b5c4d] mt-2.5 leading-relaxed">
                    {selectedDish.description}
                  </p>
                )}
              </div>

              {/* 手账便签风食材清单 */}
              <div className="journal-lined rounded-2xl border border-[#e5d8c2] p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-journal text-sm font-bold text-[#3d3127]">
                    📝 食材与分量
                  </span>
                  <span className="text-[11px] text-[#9b8a77]">
                    如有忌口可在下单时备注哦
                  </span>
                </div>
                {selectedDish.ingredients.length === 0 ? (
                  <p className="text-xs text-[#9b8a77] py-2">
                    大厨暂未填写详细食材
                  </p>
                ) : (
                  <ul className="space-y-1.5">
                    {selectedDish.ingredients.map((ing, idx) => (
                      <li
                        key={`${ing.name}-${idx}`}
                        className="flex items-baseline justify-between text-sm py-0.5"
                      >
                        <span className="text-[#3d3127]">
                          · {ing.name}
                          {ing.note && (
                            <span className="text-xs text-[#9b8a77] ml-1.5">
                              ({ing.note})
                            </span>
                          )}
                        </span>
                        <span className="font-medium text-[#b8553b] shrink-0 ml-2">
                          {formatIngredient(ing)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {/* 弹窗底部操作栏 */}
            <div className="p-4 border-t border-[#ebe0ce] bg-[#faf6ee] flex items-center justify-between gap-3 safe-bottom-sheet">
              <div className="text-xs text-[#7e6e5d]">
                已点{" "}
                <strong className="text-[#c85a3f] text-sm">
                  {cart[selectedDish.id]?.quantity || 0}
                </strong>{" "}
                份
              </div>
              <div className="flex items-center gap-2">
                {(cart[selectedDish.id]?.quantity || 0) > 0 && (
                  <button
                    type="button"
                    onClick={() => updateCart(selectedDish, -1)}
                    className="px-3.5 py-2 rounded-xl border border-[#d8c6ac] bg-[#fffdf9] text-sm text-[#5c4b3b]"
                  >
                    减一份
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    updateCart(selectedDish, 1);
                    setSelectedDish(null);
                  }}
                  className="px-5 py-2 rounded-xl bg-[#c85a3f] text-white text-sm font-medium shadow-[0_2px_6px_rgba(200,90,63,0.3)] active:scale-95 transition"
                >
                  加入今日菜单
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 购物车与提交菜单抽屉 */}
      {cartOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#2c2219]/45 backdrop-blur-[2px] flex items-end sm:items-center justify-center"
          onClick={() => setCartOpen(false)}
        >
          <form
            onSubmit={handleSubmitOrder}
            onClick={(e) => e.stopPropagation()}
            className="bg-[#fffdf9] w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl border border-[#e3d5be] shadow-2xl max-h-[90dvh] flex flex-col overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-dashed border-[#e2d3bc] flex items-center justify-between bg-[#faf5eb]">
              <div>
                <h3 className="font-journal text-lg font-bold text-[#3d3127]">
                  今日聚餐点菜单
                </h3>
                <p className="text-xs text-[#8d7c69]">
                  填好信息提交，大厨后台会自动算好买菜清单哦
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="p-1.5 rounded-full hover:bg-[#efe6d5] text-[#7e6e5d]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-5">
              {/* 已选菜品列表 */}
              <div className="space-y-2.5">
                {cartItems.map(({ dish, quantity }) => (
                  <div
                    key={dish.id}
                    className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-[#faf6ee] border border-[#ebe0ce]"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {dish.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={dish.image_url}
                          alt={dish.name}
                          className="w-11 h-11 rounded-lg object-cover border border-[#e3d5be] shrink-0"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-lg bg-[#efe6d5] flex items-center justify-center shrink-0">
                          🍱
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="font-journal text-sm font-bold text-[#3d3127] truncate">
                          {dish.name}
                        </p>
                        <p className="text-[11px] text-[#9b8a77]">
                          {dish.ingredients.length} 种食材 · 约 {dish.cook_time}分钟
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => updateCart(dish, -1)}
                        className="w-6 h-6 rounded-full border border-[#d8c6ac] bg-white flex items-center justify-center text-[#5c4b3b]"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="text-sm font-bold w-4 text-center">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCart(dish, 1)}
                        className="w-6 h-6 rounded-full bg-[#c85a3f] text-white flex items-center justify-center"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* 聚餐信息表单 */}
              <div className="space-y-3 pt-2 border-t border-dashed border-[#e5d8c2]">
                <div>
                  <label className="block text-xs font-medium text-[#5c4b3b] mb-1">
                    你是哪位食客？ <span className="text-[#c85a3f]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder="例如：阿林、小王一家"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#faf6ee] border border-[#e2d4be] text-sm focus:outline-none focus:border-[#c85a3f]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#5c4b3b] mb-1">
                      用餐人数
                    </label>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={30}
                      value={dinersCount}
                      placeholder="2"
                      onChange={(e) => setDinersCount(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#faf6ee] border border-[#e2d4be] text-sm focus:outline-none focus:border-[#c85a3f]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#5c4b3b] mb-1">
                      约饭时间
                    </label>
                    <input
                      type="text"
                      value={mealDate}
                      onChange={(e) => setMealDate(e.target.value)}
                      placeholder="如：周六晚 6点半"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#faf6ee] border border-[#e2d4be] text-sm focus:outline-none focus:border-[#c85a3f]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#5c4b3b] mb-1">
                    给大厨留句话（忌口 / 辣度 / 过敏）
                  </label>
                  <textarea
                    rows={2}
                    value={orderNote}
                    onChange={(e) => setOrderNote(e.target.value)}
                    placeholder="例如：不要香菜、红烧肉偏甜一点、我带水果来！"
                    className="w-full px-3.5 py-2 rounded-xl bg-[#faf6ee] border border-[#e2d4be] text-sm focus:outline-none focus:border-[#c85a3f] resize-none"
                  />
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-[#ebe0ce] bg-[#faf5eb] safe-bottom-sheet">
              <button
                type="submit"
                disabled={submitting || cartItems.length === 0}
                className="w-full py-3 rounded-2xl bg-[#c85a3f] text-white font-journal font-bold text-base shadow-[0_4px_12px_rgba(200,90,63,0.3)] disabled:opacity-50 active:scale-[0.99] transition"
              >
                {submitting ? "正在递给大厨..." : `提交菜单（共 ${totalCount} 道）`}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 下单成功手账回执弹窗 */}
      {submittedOrder && (
        <div
          className="fixed inset-0 z-50 bg-[#2c2219]/45 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setSubmittedOrder(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="washi-tape bg-[#fffdf9] w-full max-w-sm rounded-3xl border border-[#e2d3bc] p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-[#5e7f57] font-medium">
                  已送达后厨手账本
                </p>
                <h3 className="font-journal text-xl font-bold text-[#3d3127] mt-0.5">
                  点菜成功啦！
                </h3>
              </div>
              <div className="hanko-stamp px-2 py-1 rounded text-xs font-journal font-bold">
                已接单
              </div>
            </div>

            <div className="journal-lined rounded-2xl border border-[#e6dac6] p-4 space-y-2 text-sm">
              <p className="text-[#5c4b3b]">
                食客：<strong>{submittedOrder.guest_name}</strong>（
                {submittedOrder.diners_count}人）
              </p>
              {submittedOrder.meal_date && (
                <p className="text-[#5c4b3b]">
                  时间：<strong>{submittedOrder.meal_date}</strong>
                </p>
              )}
              <div className="pt-1 border-t border-dashed border-[#e2d3bc]">
                {submittedOrder.items.map((item, idx) => (
                  <p key={idx} className="text-[#3d3127] py-0.5">
                    {idx + 1}. {item.dish_name}
                    {item.quantity > 1 && (
                      <span className="text-[#c85a3f] ml-1">
                        × {item.quantity}
                      </span>
                    )}
                  </p>
                ))}
              </div>
              {submittedOrder.note && (
                <p className="text-xs text-[#8d7c69] pt-1">
                  备注：{submittedOrder.note}
                </p>
              )}
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={copyReceiptText}
                className="flex-1 py-2.5 rounded-xl border border-[#d8c6ac] bg-[#faf6ee] text-sm font-medium text-[#4a3c2f] inline-flex items-center justify-center gap-1.5"
              >
                {copiedReceipt ? (
                  <>
                    <Check className="w-4 h-4 text-[#5e7f57]" />
                    <span>已复制</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>复制发微信</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setSubmittedOrder(null)}
                className="flex-1 py-2.5 rounded-xl bg-[#c85a3f] text-white text-sm font-medium"
              >
                好的，等开饭
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
