"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  ChefHat,
  ClipboardList,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  FolderKanban,
  Lock,
  LogOut,
  Plus,
  RotateCcw,
  ShoppingBasket,
  Trash2,
  Utensils,
} from "lucide-react";
import DishEditorModal from "@/components/DishEditorModal";
import { buildShoppingList, formatIngredient } from "@/lib/shopping-list";
import {
  clearPasscode,
  deleteCategory,
  deleteDish,
  deleteOrder,
  fetchMenu,
  fetchOrders,
  getSavedPasscode,
  resetDemoData,
  saveCategory,
  saveDish,
  savePasscode,
  updateOrderStatus,
  verifyAdminPasscode,
} from "@/lib/store";
import { Category, Dish, Order, OrderStatus } from "@/lib/types";

type AdminTab = "dishes" | "orders" | "categories";

const STATUS_META: Record<
  OrderStatus,
  { label: string; badge: string }
> = {
  pending: {
    label: "待买菜",
    badge: "bg-[#f7e4de] text-[#b84b31] border-[#ebc6bb]",
  },
  preparing: {
    label: "备菜中",
    badge: "bg-[#f3e2b3]/70 text-[#8b621a] border-[#e2cb8b]",
  },
  done: {
    label: "已上桌",
    badge: "bg-[#e6efe2] text-[#4b6d45] border-[#c8dec1]",
  },
};

const CHECKED_SHOPPING_KEY = "home_kitchen_shopping_checked_v1";

export default function AdminPage() {
  const [passcode, setPasscode] = useState("");
  const [inputCode, setInputCode] = useState("");
  const [authChecking, setAuthChecking] = useState(true);
  const [unlocked, setUnlocked] = useState(false);
  const [authError, setAuthError] = useState("");

  const [mode, setMode] = useState<"supabase" | "demo">("demo");
  const [activeTab, setActiveTab] = useState<AdminTab>("dishes");
  const [categories, setCategories] = useState<Category[]>([]);
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  // 菜品管理状态
  const [filterCatId, setFilterCatId] = useState<string>("all");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingDish, setEditingDish] = useState<Dish | null>(null);

  // 买菜清单状态
  const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([]);
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});
  const [copiedShopping, setCopiedShopping] = useState(false);

  // 分类管理表单
  const [newCatName, setNewCatName] = useState("");
  const [newCatIcon, setNewCatIcon] = useState("🍱");
  const [savingCat, setSavingCat] = useState(false);

  // 读取买菜清单已勾选状态
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(CHECKED_SHOPPING_KEY);
      if (saved) setCheckedItems(JSON.parse(saved));
    } catch {
      // ignore
    }
  }, []);

  const toggleCheckedItem = (key: string) => {
    setCheckedItems((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        window.localStorage.setItem(CHECKED_SHOPPING_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const loadAllData = useCallback(async (code: string) => {
    setLoadingData(true);
    try {
      const menu = await fetchMenu();
      setMode(menu.mode);
      setCategories(menu.categories);
      setDishes(menu.dishes);

      const orderList = await fetchOrders(menu.mode, code);
      setOrders(orderList);

      // 默认选中所有“待买菜”或“备菜中”的订单，方便立刻看到买菜清单
      const activeIds = orderList
        .filter((o) => o.status !== "done")
        .map((o) => o.id);
      setSelectedOrderIds(
        activeIds.length > 0
          ? activeIds
          : orderList[0]
          ? [orderList[0].id]
          : []
      );
    } catch (err) {
      alert(err instanceof Error ? err.message : "加载后台数据失败");
    } finally {
      setLoadingData(false);
    }
  }, []);

  // 启动时校验已保存口令
  useEffect(() => {
    const saved = getSavedPasscode();
    if (!saved) {
      setAuthChecking(false);
      return;
    }
    verifyAdminPasscode(saved)
      .then((res) => {
        setMode(res.mode);
        if (res.valid) {
          setPasscode(saved);
          setUnlocked(true);
          loadAllData(saved);
        } else {
          clearPasscode();
        }
      })
      .finally(() => setAuthChecking(false));
  }, [loadAllData]);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    const code = inputCode.trim();
    if (!code) return;
    const res = await verifyAdminPasscode(code);
    setMode(res.mode);
    if (res.valid) {
      savePasscode(code);
      setPasscode(code);
      setUnlocked(true);
      loadAllData(code);
    } else {
      setAuthError("暗号不对哦，默认口令是 123456（可在环境变量修改）");
    }
  };

  const handleLogout = () => {
    clearPasscode();
    setUnlocked(false);
    setPasscode("");
    setInputCode("");
  };

  // 保存菜品
  const handleSaveDish = async (dishPayload: Omit<Dish, "id"> & { id?: string }) => {
    await saveDish(mode, passcode, dishPayload);
    await loadAllData(passcode);
  };

  const handleToggleAvailable = async (dish: Dish) => {
    await saveDish(mode, passcode, {
      ...dish,
      is_available: !dish.is_available,
    });
    setDishes((prev) =>
      prev.map((d) =>
        d.id === dish.id ? { ...d, is_available: !d.is_available } : d
      )
    );
  };

  const handleDeleteDish = async (dish: Dish) => {
    if (!confirm(`确定从菜谱手账中删除「${dish.name}」吗？`)) return;
    await deleteDish(mode, passcode, dish.id);
    setDishes((prev) => prev.filter((d) => d.id !== dish.id));
  };

  // 分类操作
  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    setSavingCat(true);
    try {
      const created = await saveCategory(mode, passcode, {
        name: newCatName.trim(),
        icon: newCatIcon.trim() || "🍱",
        sort_order: categories.length + 1,
      });
      setCategories((prev) => [...prev, created]);
      setNewCatName("");
      setNewCatIcon("🍱");
    } catch (err) {
      alert(err instanceof Error ? err.message : "添加分类失败");
    } finally {
      setSavingCat(false);
    }
  };

  const handleDeleteCategory = async (cat: Category) => {
    if (!confirm(`确定删除分类「${cat.name}」吗？（分类下的菜品不会丢失）`))
      return;
    await deleteCategory(mode, passcode, cat.id);
    setCategories((prev) => prev.filter((c) => c.id !== cat.id));
  };

  // 订单与买菜清单
  const toggleSelectOrder = (id: string) => {
    setSelectedOrderIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleChangeOrderStatus = async (orderId: string, status: OrderStatus) => {
    await updateOrderStatus(mode, passcode, orderId, status);
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status } : o))
    );
  };

  const handleDeleteOrder = async (orderId: string) => {
    if (!confirm("确定删除这条点菜记录吗？")) return;
    await deleteOrder(mode, passcode, orderId);
    setOrders((prev) => prev.filter((o) => o.id !== orderId));
    setSelectedOrderIds((prev) => prev.filter((x) => x !== orderId));
  };

  const selectedOrders = useMemo(
    () => orders.filter((o) => selectedOrderIds.includes(o.id)),
    [orders, selectedOrderIds]
  );

  const shoppingList = useMemo(
    () => buildShoppingList(selectedOrders),
    [selectedOrders]
  );

  const checkedCount = useMemo(
    () => shoppingList.filter((item) => checkedItems[item.key]).length,
    [shoppingList, checkedItems]
  );

  const copyShoppingListText = () => {
    if (shoppingList.length === 0) return;
    const dishSummary = selectedOrders
      .flatMap((o) =>
        o.items.map(
          (i) => `${i.dish_name}${i.quantity > 1 ? `×${i.quantity}` : ""}`
        )
      )
      .join("、");
    const lines = [
      "🛒 【小家食堂 · 买菜采购清单】",
      `菜单：${dishSummary}`,
      "----------------",
      ...shoppingList.map(
        (item) =>
          `${checkedItems[item.key] ? "✅" : "⬜"} ${item.name}：${item.displayAmount}`
      ),
    ];
    navigator.clipboard?.writeText(lines.join("\n"));
    setCopiedShopping(true);
    setTimeout(() => setCopiedShopping(false), 2000);
  };

  const filteredDishes = useMemo(() => {
    if (filterCatId === "all") return dishes;
    return dishes.filter((d) => d.category_id === filterCatId);
  }, [dishes, filterCatId]);

  const getCategoryName = (catId: string | null) => {
    const cat = categories.find((c) => c.id === catId);
    return cat ? `${cat.icon} ${cat.name}` : "未分类";
  };

  // 加载中
  if (authChecking) {
    return (
      <div className="journal-paper min-h-dvh flex items-center justify-center text-[#7e6e5d] text-sm font-journal">
        正在核对后厨钥匙...
      </div>
    );
  }

  // 口令解锁界面
  if (!unlocked) {
    return (
      <div className="journal-paper min-h-dvh flex items-center justify-center p-4">
        <div className="washi-tape journal-card w-full max-w-sm rounded-3xl p-6 space-y-5">
          <div className="text-center space-y-2">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#f7e4de] border border-[#ebc6bb] flex items-center justify-center text-[#c85a3f]">
              <ChefHat className="w-7 h-7" />
            </div>
            <h1 className="font-journal text-xl font-bold text-[#3d3127]">
              大厨手账后台
            </h1>
            <p className="text-xs text-[#7e6e5d]">
              输入家庭暗号即可上传菜品、记食材重量、看买菜清单
            </p>
          </div>

          <form onSubmit={handleUnlock} className="space-y-3">
            <div className="relative">
              <Lock className="w-4 h-4 text-[#a69583] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                value={inputCode}
                onChange={(e) => setInputCode(e.target.value)}
                placeholder="请输入大厨暗号（默认 123456）"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#faf6ee] border border-[#e2d4be] text-sm focus:outline-none focus:border-[#c85a3f]"
              />
            </div>

            {authError && (
              <p className="text-xs text-[#c85a3f] px-1">{authError}</p>
            )}

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[#c85a3f] text-white font-journal font-bold text-sm shadow-[0_3px_10px_rgba(200,90,63,0.28)] active:scale-[0.99] transition"
            >
              进入后厨
            </button>
          </form>

          <div className="flex items-center justify-between pt-2 border-t border-dashed border-[#e5d8c2] text-xs">
            <Link
              href="/"
              className="text-[#7e6e5d] hover:text-[#3d3127] inline-flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              返回点菜首页
            </Link>
            <button
              type="button"
              onClick={() => setInputCode("123456")}
              className="text-[#c85a3f] hover:underline"
            >
              填入默认暗号
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="journal-paper min-h-dvh pb-16">
      <div className="max-w-3xl mx-auto">
        {/* 顶部栏 */}
        <header className="sticky top-0 z-30 bg-[#f8f4ec]/95 backdrop-blur-sm border-b border-[#e6dac6] px-4 pt-4 pb-3 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Link
                href="/"
                className="p-2 rounded-xl bg-[#fffdf9] border border-[#e2d4be] text-[#5c4b3b] hover:bg-[#f2e8d7]"
                aria-label="返回菜单"
              >
                <ArrowLeft className="w-4 h-4" />
              </Link>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="font-journal text-lg font-bold text-[#3d3127]">
                    大厨手账后台
                  </h1>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full border ${
                      mode === "supabase"
                        ? "bg-[#e6efe2] border-[#c8dec1] text-[#4b6d45]"
                        : "bg-[#f3e2b3]/70 border-[#e2cb8b] text-[#845c17]"
                    }`}
                  >
                    {mode === "supabase" ? "Supabase 云端同步" : "本地体验模式"}
                  </span>
                </div>
                <p className="text-[11px] text-[#8d7c69]">
                  随时用手机传新菜、记重量、一键出买菜清单
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {mode === "demo" && (
                <button
                  type="button"
                  onClick={() => {
                    if (confirm("重置为初始示例菜品与订单？")) {
                      resetDemoData();
                      loadAllData(passcode);
                    }
                  }}
                  title="重置示例数据"
                  className="p-2 rounded-xl bg-[#fffdf9] border border-[#e2d4be] text-[#7e6e5d] hover:text-[#3d3127]"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={handleLogout}
                title="退出后台"
                className="p-2 rounded-xl bg-[#fffdf9] border border-[#e2d4be] text-[#7e6e5d] hover:text-[#c85a3f]"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* 3 个核心标签页 */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("dishes")}
              className={`py-2 px-2 rounded-xl text-xs font-medium inline-flex items-center justify-center gap-1.5 border transition ${
                activeTab === "dishes"
                  ? "bg-[#3d3127] text-[#fffdf9] border-[#3d3127] shadow-sm"
                  : "bg-[#fffdf9] text-[#6d5c4b] border-[#e2d4be]"
              }`}
            >
              <Utensils className="w-3.5 h-3.5" />
              <span>菜品 ({dishes.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("orders")}
              className={`py-2 px-2 rounded-xl text-xs font-medium inline-flex items-center justify-center gap-1.5 border transition ${
                activeTab === "orders"
                  ? "bg-[#3d3127] text-[#fffdf9] border-[#3d3127] shadow-sm"
                  : "bg-[#fffdf9] text-[#6d5c4b] border-[#e2d4be]"
              }`}
            >
              <ShoppingBasket className="w-3.5 h-3.5" />
              <span>
                买菜 & 订单 ({orders.filter((o) => o.status !== "done").length})
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("categories")}
              className={`py-2 px-2 rounded-xl text-xs font-medium inline-flex items-center justify-center gap-1.5 border transition ${
                activeTab === "categories"
                  ? "bg-[#3d3127] text-[#fffdf9] border-[#3d3127] shadow-sm"
                  : "bg-[#fffdf9] text-[#6d5c4b] border-[#e2d4be]"
              }`}
            >
              <FolderKanban className="w-3.5 h-3.5" />
              <span>分类 ({categories.length})</span>
            </button>
          </div>
        </header>

        <main className="p-4 space-y-4">
          {loadingData ? (
            <div className="py-16 text-center text-sm text-[#8d7c69] font-journal">
              正在整理后厨手账...
            </div>
          ) : (
            <>
              {/* ============ TAB 1：菜品 & 食材管理 ============ */}
              {activeTab === "dishes" && (
                <div className="space-y-4">
                  {/* 顶部快捷操作 + 分类筛选 */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingDish(null);
                        setEditorOpen(true);
                      }}
                      className="w-full sm:w-auto px-4 py-3 rounded-2xl bg-[#c85a3f] text-white font-journal font-bold text-sm shadow-[0_3px_10px_rgba(200,90,63,0.3)] inline-flex items-center justify-center gap-1.5 active:scale-[0.99] transition"
                    >
                      <Plus className="w-4 h-4" />
                      <span>拍照上传新菜品 & 食材重量</span>
                    </button>

                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                      <button
                        type="button"
                        onClick={() => setFilterCatId("all")}
                        className={`shrink-0 px-3 py-1.5 rounded-xl text-xs border ${
                          filterCatId === "all"
                            ? "bg-[#fffdf9] border-[#c85a3f] text-[#c85a3f] font-semibold"
                            : "bg-[#faf6ee] border-[#e2d4be] text-[#7e6e5d]"
                        }`}
                      >
                        全部
                      </button>
                      {categories.map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setFilterCatId(cat.id)}
                          className={`shrink-0 px-3 py-1.5 rounded-xl text-xs border ${
                            filterCatId === cat.id
                              ? "bg-[#fffdf9] border-[#c85a3f] text-[#c85a3f] font-semibold"
                              : "bg-[#faf6ee] border-[#e2d4be] text-[#7e6e5d]"
                          }`}
                        >
                          {cat.icon} {cat.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 菜品卡片列表 */}
                  {filteredDishes.length === 0 ? (
                    <div className="journal-card rounded-2xl p-10 text-center space-y-2">
                      <p className="text-3xl">🍳</p>
                      <p className="font-journal text-sm text-[#6d5d4d]">
                        这个分类还没有菜品，点上方按钮上传第一道拿手菜吧！
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {filteredDishes.map((dish) => (
                        <div
                          key={dish.id}
                          className={`journal-card rounded-2xl p-3 flex gap-3 ${
                            !dish.is_available ? "opacity-65" : ""
                          }`}
                        >
                          <div className="polaroid-frame w-20 h-20 rounded-xl shrink-0 overflow-hidden bg-[#f5ede0]">
                            {dish.image_url ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={dish.image_url}
                                alt={dish.name}
                                className="w-full h-full object-cover rounded-lg"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-2xl">
                                🍱
                              </div>
                            )}
                          </div>

                          <div className="flex-1 min-w-0 space-y-1.5">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <h3 className="font-journal text-base font-bold text-[#3d3127] truncate">
                                  {dish.name}
                                </h3>
                                <p className="text-[11px] text-[#8d7c69]">
                                  {getCategoryName(dish.category_id)} · 约{" "}
                                  {dish.cook_time} 分钟
                                  {!dish.is_available && (
                                    <span className="ml-1.5 text-[#c85a3f]">
                                      (已暂停供应)
                                    </span>
                                  )}
                                </p>
                              </div>

                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleToggleAvailable(dish)}
                                  title={dish.is_available ? "暂时下架" : "重新上架"}
                                  className="p-1.5 rounded-lg bg-[#faf6ee] border border-[#e5d8c2] text-[#7e6e5d] hover:text-[#3d3127]"
                                >
                                  {dish.is_available ? (
                                    <Eye className="w-3.5 h-3.5" />
                                  ) : (
                                    <EyeOff className="w-3.5 h-3.5" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingDish(dish);
                                    setEditorOpen(true);
                                  }}
                                  title="编辑菜品与食材"
                                  className="p-1.5 rounded-lg bg-[#faf6ee] border border-[#e5d8c2] text-[#5c4b3b] hover:text-[#c85a3f]"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteDish(dish)}
                                  title="删除菜品"
                                  className="p-1.5 rounded-lg bg-[#faf6ee] border border-[#e5d8c2] text-[#a07668] hover:text-[#c85a3f]"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            {/* 食材重量胶囊预览 */}
                            <div className="flex flex-wrap gap-1 pt-0.5">
                              {dish.ingredients.length === 0 ? (
                                <span className="text-[11px] text-[#b09f8d]">
                                  暂未记录食材重量
                                </span>
                              ) : (
                                dish.ingredients.map((ing, idx) => (
                                  <span
                                    key={idx}
                                    className="text-[11px] px-2 py-0.5 rounded-md bg-[#f7f1e5] border border-[#e8dcc7] text-[#5c4b3b]"
                                  >
                                    {ing.name}{" "}
                                    <strong className="text-[#b8553b] font-medium">
                                      {formatIngredient(ing)}
                                    </strong>
                                  </span>
                                ))
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ============ TAB 2：点菜订单 & 自动汇总买菜清单 ============ */}
              {activeTab === "orders" && (
                <div className="space-y-5">
                  {/* 买菜清单手账便签卡 */}
                  <section className="washi-tape journal-card rounded-3xl p-5 space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h2 className="font-journal text-lg font-bold text-[#3d3127] flex items-center gap-1.5">
                          <ClipboardList className="w-5 h-5 text-[#5e7f57]" />
                          <span>自动汇总买菜清单</span>
                        </h2>
                        <p className="text-xs text-[#8d7c69] mt-0.5">
                          已勾选 {selectedOrders.length} 份订单 · 共{" "}
                          {shoppingList.length} 种食材（已买 {checkedCount}/
                          {shoppingList.length}）
                        </p>
                      </div>

                      {shoppingList.length > 0 && (
                        <button
                          type="button"
                          onClick={copyShoppingListText}
                          className="shrink-0 px-3 py-1.5 rounded-xl bg-[#e6efe2] border border-[#c8dec1] text-[#45683f] text-xs font-medium inline-flex items-center gap-1 active:scale-95 transition"
                        >
                          {copiedShopping ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>已复制</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>复制清单</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>

                    {shoppingList.length === 0 ? (
                      <div className="py-8 text-center text-xs text-[#9b8a77] border border-dashed border-[#e2d4be] rounded-2xl">
                        请在下方勾选至少一条朋友的点菜订单，系统会自动把所有食材重量合并算好
                      </div>
                    ) : (
                      <div className="journal-lined rounded-2xl border border-[#e5d8c2] p-3 sm:p-4 divide-y divide-dashed divide-[#ece1cf]">
                        {shoppingList.map((entry) => {
                          const checked = Boolean(checkedItems[entry.key]);
                          return (
                            <label
                              key={entry.key}
                              className="flex items-start gap-3 py-2.5 cursor-pointer select-none"
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleCheckedItem(entry.key)}
                                className="mt-1 w-4 h-4 rounded accent-[#5e7f57] shrink-0"
                              />
                              <div className="flex-1 min-w-0">
                                <div className="flex items-baseline justify-between gap-2">
                                  <span
                                    className={`text-sm font-semibold ${
                                      checked
                                        ? "line-through text-[#a69583]"
                                        : "text-[#3d3127]"
                                    }`}
                                  >
                                    {entry.name}
                                  </span>
                                  <span
                                    className={`text-sm font-bold shrink-0 ${
                                      checked
                                        ? "line-through text-[#b5a594]"
                                        : "text-[#c85a3f]"
                                    }`}
                                  >
                                    {entry.displayAmount}
                                  </span>
                                </div>
                                <p className="text-[11px] text-[#9b8a77] mt-0.5 leading-relaxed">
                                  用于：
                                  {entry.sources
                                    .map((s) => `${s.dishName}(${s.detail})`)
                                    .join(" · ")}
                                </p>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </section>

                  {/* 朋友点菜记录列表 */}
                  <section className="space-y-3">
                    <div className="flex items-center justify-between px-1">
                      <h3 className="font-journal text-base font-bold text-[#3d3127]">
                        朋友点菜记录（勾选加入上方买菜清单）
                      </h3>
                      <span className="text-xs text-[#9b8a77]">
                        共 {orders.length} 单
                      </span>
                    </div>

                    {orders.length === 0 ? (
                      <div className="journal-card rounded-2xl p-8 text-center text-xs text-[#8d7c69]">
                        还没有朋友下单呢，快把首页网址分享到微信群里吧～
                      </div>
                    ) : (
                      orders.map((order) => {
                        const isSelected = selectedOrderIds.includes(order.id);
                        const meta = STATUS_META[order.status] || STATUS_META.pending;
                        return (
                          <div
                            key={order.id}
                            className={`journal-card rounded-2xl p-4 space-y-3 transition ${
                              isSelected
                                ? "ring-2 ring-[#5e7f57]/50 border-[#8cb084]"
                                : ""
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <label className="flex items-start gap-2.5 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={() => toggleSelectOrder(order.id)}
                                  className="mt-1 w-4 h-4 accent-[#5e7f57]"
                                />
                                <div>
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="font-journal text-base font-bold text-[#3d3127]">
                                      {order.guest_name}
                                    </span>
                                    <span className="text-xs text-[#8d7c69]">
                                      {order.diners_count}人
                                      {order.meal_date
                                        ? ` · ${order.meal_date}`
                                        : ""}
                                    </span>
                                    <span
                                      className={`text-[10px] px-2 py-0.5 rounded-full border ${meta.badge}`}
                                    >
                                      {meta.label}
                                    </span>
                                  </div>
                                  {order.note && (
                                    <p className="text-xs text-[#8b5e3c] bg-[#faf2e2] px-2.5 py-1 rounded-lg mt-1.5 inline-block">
                                      💬 备注：{order.note}
                                    </p>
                                  )}
                                </div>
                              </label>

                              <button
                                type="button"
                                onClick={() => handleDeleteOrder(order.id)}
                                className="p-1.5 text-[#a68c7c] hover:text-[#c85a3f]"
                                title="删除订单"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>

                            {/* 所点菜品 */}
                            <div className="flex flex-wrap gap-1.5 pl-6">
                              {order.items.map((item, idx) => (
                                <span
                                  key={idx}
                                  className="text-xs px-2.5 py-1 rounded-xl bg-[#faf6ee] border border-[#e6dac6] text-[#3d3127]"
                                >
                                  {item.dish_name}
                                  {item.quantity > 1 && (
                                    <strong className="text-[#c85a3f] ml-1">
                                      ×{item.quantity}
                                    </strong>
                                  )}
                                </span>
                              ))}
                            </div>

                            {/* 状态切换按钮 */}
                            <div className="flex items-center justify-between pt-2 border-t border-dashed border-[#ece1cf] pl-6">
                              <span className="text-[10px] text-[#a69583]">
                                {new Date(order.created_at).toLocaleString(
                                  "zh-CN",
                                  {
                                    month: "numeric",
                                    day: "numeric",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  }
                                )}
                              </span>
                              <div className="flex gap-1.5">
                                {(
                                  ["pending", "preparing", "done"] as OrderStatus[]
                                ).map((st) => (
                                  <button
                                    key={st}
                                    type="button"
                                    onClick={() =>
                                      handleChangeOrderStatus(order.id, st)
                                    }
                                    className={`px-2.5 py-1 rounded-lg text-[11px] border transition ${
                                      order.status === st
                                        ? "bg-[#3d3127] text-white border-[#3d3127]"
                                        : "bg-[#faf6ee] text-[#7e6e5d] border-[#e2d4be]"
                                    }`}
                                  >
                                    {STATUS_META[st].label}
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </section>
                </div>
              )}

              {/* ============ TAB 3：菜品分类管理 ============ */}
              {activeTab === "categories" && (
                <div className="space-y-4">
                  <form
                    onSubmit={handleAddCategory}
                    className="journal-card rounded-2xl p-4 space-y-3"
                  >
                    <h3 className="font-journal text-base font-bold text-[#3d3127]">
                      新增菜品分类
                    </h3>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newCatIcon}
                        onChange={(e) => setNewCatIcon(e.target.value)}
                        placeholder="Emoji"
                        className="w-16 px-2 py-2.5 rounded-xl bg-[#faf6ee] border border-[#e2d4be] text-center text-base focus:outline-none focus:border-[#c85a3f]"
                      />
                      <input
                        type="text"
                        required
                        value={newCatName}
                        onChange={(e) => setNewCatName(e.target.value)}
                        placeholder="分类名，如：海鲜水产、烘焙甜品"
                        className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#faf6ee] border border-[#e2d4be] text-sm focus:outline-none focus:border-[#c85a3f]"
                      />
                      <button
                        type="submit"
                        disabled={savingCat}
                        className="px-4 py-2.5 rounded-xl bg-[#c85a3f] text-white text-sm font-medium shrink-0 disabled:opacity-50"
                      >
                        添加
                      </button>
                    </div>
                  </form>

                  <div className="space-y-2">
                    {categories.map((cat) => {
                      const count = dishes.filter(
                        (d) => d.category_id === cat.id
                      ).length;
                      return (
                        <div
                          key={cat.id}
                          className="journal-card rounded-2xl px-4 py-3 flex items-center justify-between"
                        >
                          <div className="flex items-center gap-3">
                            <span className="text-xl">{cat.icon}</span>
                            <div>
                              <p className="font-journal text-sm font-bold text-[#3d3127]">
                                {cat.name}
                              </p>
                              <p className="text-[11px] text-[#9b8a77]">
                                包含 {count} 道菜
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteCategory(cat)}
                            className="p-2 rounded-xl text-[#a68c7c] hover:text-[#c85a3f] hover:bg-[#f7e4de]"
                            aria-label="删除分类"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* 菜品编辑/新建弹窗 */}
      {editorOpen && (
        <DishEditorModal
          mode={mode}
          passcode={passcode}
          categories={categories}
          initialDish={editingDish}
          onClose={() => setEditorOpen(false)}
          onSave={handleSaveDish}
        />
      )}
    </div>
  );
}
