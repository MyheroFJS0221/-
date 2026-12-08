"use client";

import { DEMO_CATEGORIES, DEMO_DISHES, DEMO_ORDERS } from "./demo-data";
import {
  Category,
  Dish,
  MenuData,
  Order,
  OrderItem,
  OrderStatus,
} from "./types";

const LS_KEYS = {
  categories: "home_kitchen_demo_categories_v1",
  dishes: "home_kitchen_demo_dishes_v1",
  orders: "home_kitchen_demo_orders_v1",
  passcode: "home_kitchen_admin_passcode_v1",
};

function readLS<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      window.localStorage.setItem(key, JSON.stringify(fallback));
      return fallback;
    }
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLS<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.error("LocalStorage 写入失败（可能是本地图片太多导致空间不足）:", e);
    throw new Error("浏览器本地存储空间已满，请减少体验模式下的图片或配置 Supabase 云存储。");
  }
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function getSavedPasscode(): string {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem(LS_KEYS.passcode) || "";
}

export function savePasscode(passcode: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(LS_KEYS.passcode, passcode);
}

export function clearPasscode(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(LS_KEYS.passcode);
}

export async function fetchMenu(): Promise<MenuData> {
  const res = await fetch("/api/menu", { cache: "no-store" });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "加载菜单失败");
  }
  if (data.mode === "demo") {
    return {
      mode: "demo",
      categories: readLS<Category[]>(LS_KEYS.categories, DEMO_CATEGORIES),
      dishes: readLS<Dish[]>(LS_KEYS.dishes, DEMO_DISHES),
    };
  }
  return {
    mode: "supabase",
    categories: data.categories || [],
    dishes: data.dishes || [],
  };
}

export async function submitOrder(
  mode: "supabase" | "demo",
  payload: {
    guest_name: string;
    diners_count: number;
    meal_date: string;
    note: string;
    items: OrderItem[];
  }
): Promise<Order> {
  if (mode === "demo") {
    const orders = readLS<Order[]>(LS_KEYS.orders, DEMO_ORDERS);
    const newOrder: Order = {
      id: makeId("order"),
      guest_name: payload.guest_name,
      diners_count: payload.diners_count,
      meal_date: payload.meal_date,
      note: payload.note,
      status: "pending",
      created_at: new Date().toISOString(),
      items: payload.items.map((item) => ({
        ...item,
        id: makeId("oi"),
      })),
    };
    writeLS(LS_KEYS.orders, [newOrder, ...orders]);
    return newOrder;
  }

  const res = await fetch("/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "下单失败");
  return data.order;
}

export async function verifyAdminPasscode(
  passcode: string
): Promise<{ valid: boolean; mode: "supabase" | "demo" }> {
  const res = await fetch("/api/admin/auth", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ passcode }),
  });
  const data = await res.json();
  return { valid: Boolean(data.valid), mode: data.mode || "demo" };
}

export async function fetchOrders(
  mode: "supabase" | "demo",
  passcode: string
): Promise<Order[]> {
  if (mode === "demo") {
    return readLS<Order[]>(LS_KEYS.orders, DEMO_ORDERS);
  }
  const res = await fetch("/api/orders", {
    headers: { "x-admin-passcode": passcode },
    cache: "no-store",
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "获取订单失败");
  return data.orders || [];
}

export async function updateOrderStatus(
  mode: "supabase" | "demo",
  passcode: string,
  orderId: string,
  status: OrderStatus
): Promise<void> {
  if (mode === "demo") {
    const orders = readLS<Order[]>(LS_KEYS.orders, DEMO_ORDERS);
    writeLS(
      LS_KEYS.orders,
      orders.map((o) => (o.id === orderId ? { ...o, status } : o))
    );
    return;
  }
  const res = await fetch(`/api/orders/${orderId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      "x-admin-passcode": passcode,
    },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || "更新订单状态失败");
  }
}

export async function deleteOrder(
  mode: "supabase" | "demo",
  passcode: string,
  orderId: string
): Promise<void> {
  if (mode === "demo") {
    const orders = readLS<Order[]>(LS_KEYS.orders, DEMO_ORDERS);
    writeLS(
      LS_KEYS.orders,
      orders.filter((o) => o.id !== orderId)
    );
    return;
  }
  const res = await fetch(`/api/orders/${orderId}`, {
    method: "DELETE",
    headers: { "x-admin-passcode": passcode },
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || "删除订单失败");
  }
}

export async function saveDish(
  mode: "supabase" | "demo",
  passcode: string,
  dish: Omit<Dish, "id"> & { id?: string }
): Promise<Dish> {
  if (mode === "demo") {
    const dishes = readLS<Dish[]>(LS_KEYS.dishes, DEMO_DISHES);
    if (dish.id) {
      const updated: Dish = { ...dish, id: dish.id };
      writeLS(
        LS_KEYS.dishes,
        dishes.map((d) => (d.id === dish.id ? updated : d))
      );
      return updated;
    } else {
      const created: Dish = {
        ...dish,
        id: makeId("dish"),
        created_at: new Date().toISOString(),
      };
      writeLS(LS_KEYS.dishes, [created, ...dishes]);
      return created;
    }
  }

  const url = dish.id ? `/api/admin/dishes/${dish.id}` : "/api/admin/dishes";
  const method = dish.id ? "PUT" : "POST";
  const res = await fetch(url, {
    method,
    headers: {
      "Content-Type": "application/json",
      "x-admin-passcode": passcode,
    },
    body: JSON.stringify(dish),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "保存菜品失败");
  return data.dish;
}

export async function deleteDish(
  mode: "supabase" | "demo",
  passcode: string,
  dishId: string
): Promise<void> {
  if (mode === "demo") {
    const dishes = readLS<Dish[]>(LS_KEYS.dishes, DEMO_DISHES);
    writeLS(
      LS_KEYS.dishes,
      dishes.filter((d) => d.id !== dishId)
    );
    return;
  }
  const res = await fetch(`/api/admin/dishes/${dishId}`, {
    method: "DELETE",
    headers: { "x-admin-passcode": passcode },
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || "删除菜品失败");
  }
}

export async function saveCategory(
  mode: "supabase" | "demo",
  passcode: string,
  category: Omit<Category, "id"> & { id?: string }
): Promise<Category> {
  if (mode === "demo") {
    const categories = readLS<Category[]>(LS_KEYS.categories, DEMO_CATEGORIES);
    if (category.id) {
      const updated: Category = { ...category, id: category.id };
      writeLS(
        LS_KEYS.categories,
        categories.map((c) => (c.id === category.id ? updated : c))
      );
      return updated;
    }
    const created: Category = { ...category, id: makeId("cat") };
    writeLS(LS_KEYS.categories, [...categories, created]);
    return created;
  }

  const url = category.id
    ? `/api/admin/categories/${category.id}`
    : "/api/admin/categories";
  const method = category.id ? "PUT" : "POST";
  const res = await fetch(url, {
    method,
    headers: {
      "Content-Type": "application/json",
      "x-admin-passcode": passcode,
    },
    body: JSON.stringify(category),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "保存分类失败");
  return data.category;
}

export async function deleteCategory(
  mode: "supabase" | "demo",
  passcode: string,
  categoryId: string
): Promise<void> {
  if (mode === "demo") {
    const categories = readLS<Category[]>(LS_KEYS.categories, DEMO_CATEGORIES);
    writeLS(
      LS_KEYS.categories,
      categories.filter((c) => c.id !== categoryId)
    );
    return;
  }
  const res = await fetch(`/api/admin/categories/${categoryId}`, {
    method: "DELETE",
    headers: { "x-admin-passcode": passcode },
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || "删除分类失败");
  }
}

export async function uploadDishImage(
  mode: "supabase" | "demo",
  passcode: string,
  compressed: { file: File; dataUrl: string }
): Promise<string> {
  if (mode === "demo") {
    return compressed.dataUrl;
  }
  const formData = new FormData();
  formData.append("file", compressed.file);
  const res = await fetch("/api/admin/upload", {
    method: "POST",
    headers: { "x-admin-passcode": passcode },
    body: formData,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "图片上传失败");
  return data.url;
}

export function resetDemoData(): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(
    LS_KEYS.categories,
    JSON.stringify(DEMO_CATEGORIES)
  );
  window.localStorage.setItem(LS_KEYS.dishes, JSON.stringify(DEMO_DISHES));
  window.localStorage.setItem(LS_KEYS.orders, JSON.stringify(DEMO_ORDERS));
}
