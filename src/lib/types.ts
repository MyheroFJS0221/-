export interface Category {
  id: string;
  name: string;
  icon: string;
  sort_order: number;
}

export interface Ingredient {
  id?: string;
  name: string;
  amount: number | null;
  unit: string;
  note?: string;
}

export interface Dish {
  id: string;
  category_id: string | null;
  name: string;
  description: string;
  image_url: string;
  tags: string[];
  cook_time: number;
  is_available: boolean;
  sort_order: number;
  ingredients: Ingredient[];
  created_at?: string;
}

export interface OrderItem {
  id?: string;
  dish_id: string | null;
  dish_name: string;
  dish_image: string;
  quantity: number;
  ingredients_snapshot: Ingredient[];
}

export type OrderStatus = "pending" | "preparing" | "done";

export interface Order {
  id: string;
  guest_name: string;
  diners_count: number;
  meal_date: string;
  note: string;
  status: OrderStatus;
  created_at: string;
  items: OrderItem[];
}

export interface CartItem {
  dish: Dish;
  quantity: number;
}

export interface MenuData {
  mode: "supabase" | "demo";
  categories: Category[];
  dishes: Dish[];
}

export interface ShoppingEntry {
  key: string;
  name: string;
  displayAmount: string;
  rawAmounts: { amount: number | null; unit: string }[];
  sources: { dishName: string; detail: string }[];
}

export const COMMON_UNITS = [
  "g",
  "kg",
  "ml",
  "L",
  "个",
  "只",
  "颗",
  "根",
  "片",
  "块",
  "勺",
  "把",
  "盒",
  "袋",
  "适量",
] as const;

export const COMMON_TAGS = [
  "招牌必点",
  "下饭神器",
  "微辣",
  "不辣",
  "清淡健康",
  "快手菜",
  "需提前腌制",
  "季节限定",
] as const;
