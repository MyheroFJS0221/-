import { Ingredient, Order, ShoppingEntry } from "./types";

function formatNumber(n: number): string {
  const rounded = Math.round(n * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : String(rounded);
}

function normalizeUnit(unit: string): string {
  const u = unit.trim().toLowerCase();
  if (u === "克" || u === "g") return "g";
  if (u === "千克" || u === "公斤" || u === "kg") return "kg";
  if (u === "毫升" || u === "ml") return "ml";
  if (u === "升" || u === "l") return "L";
  if (u === "斤") return "斤";
  return unit.trim() || "适量";
}

/**
 * 将同种可换算单位（如 kg -> g, L -> ml, 斤 -> 500g）统一基准单位，便于相加汇总
 */
function toBaseUnit(amount: number | null, unit: string): {
  amount: number | null;
  unit: string;
} {
  const norm = normalizeUnit(unit);
  if (amount === null || Number.isNaN(amount)) {
    return { amount: null, unit: norm };
  }
  if (norm === "kg") return { amount: amount * 1000, unit: "g" };
  if (norm === "斤") return { amount: amount * 500, unit: "g" };
  if (norm === "L") return { amount: amount * 1000, unit: "ml" };
  return { amount, unit: norm };
}

function formatBaseAmount(amount: number | null, unit: string): string {
  if (amount === null) return unit === "适量" ? "适量" : `${unit}（适量）`;
  if (unit === "g" && amount >= 1000) {
    return `${formatNumber(amount / 1000)}kg (${formatNumber(amount)}g)`;
  }
  if (unit === "ml" && amount >= 1000) {
    return `${formatNumber(amount / 1000)}L (${formatNumber(amount)}ml)`;
  }
  return `${formatNumber(amount)}${unit}`;
}

export function formatIngredient(ing: Ingredient, multiplier = 1): string {
  if (ing.amount === null || ing.unit === "适量") {
    return ing.unit || "适量";
  }
  const scaled = ing.amount * multiplier;
  return `${formatNumber(scaled)}${ing.unit}`;
}

/**
 * 将一个或多个订单中的全部菜品食材汇总为“买菜/备菜清单”
 */
export function buildShoppingList(orders: Order[]): ShoppingEntry[] {
  const grouped = new Map<
    string,
    {
      name: string;
      unitSums: Map<string, number | null>;
      sources: { dishName: string; detail: string }[];
    }
  >();

  for (const order of orders) {
    for (const item of order.items) {
      const qty = Math.max(1, item.quantity || 1);
      const ingredients = item.ingredients_snapshot || [];

      for (const ing of ingredients) {
        const cleanName = ing.name.trim();
        if (!cleanName) continue;
        const key = cleanName.toLowerCase();

        if (!grouped.has(key)) {
          grouped.set(key, {
            name: cleanName,
            unitSums: new Map(),
            sources: [],
          });
        }
        const entry = grouped.get(key)!;

        const base = toBaseUnit(
          ing.amount !== null && !Number.isNaN(Number(ing.amount))
            ? Number(ing.amount) * qty
            : null,
          ing.unit || "适量"
        );

        const existing = entry.unitSums.get(base.unit);
        if (base.amount === null) {
          if (existing === undefined) {
            entry.unitSums.set(base.unit, null);
          }
        } else {
          entry.unitSums.set(
            base.unit,
            (typeof existing === "number" ? existing : 0) + base.amount
          );
        }

        const detail =
          qty > 1
            ? `${formatIngredient(ing, qty)}（${qty}份）`
            : formatIngredient(ing, 1);

        entry.sources.push({
          dishName: item.dish_name,
          detail: ing.note ? `${detail} · ${ing.note}` : detail,
        });
      }
    }
  }

  const result: ShoppingEntry[] = [];
  for (const [key, group] of grouped.entries()) {
    const rawAmounts: { amount: number | null; unit: string }[] = [];
    const parts: string[] = [];

    // 优先展示带精确重量的，再展示“适量”
    const entries = Array.from(group.unitSums.entries()).sort((a, b) => {
      if (a[1] !== null && b[1] === null) return -1;
      if (a[1] === null && b[1] !== null) return 1;
      return a[0].localeCompare(b[0]);
    });

    for (const [unit, amount] of entries) {
      rawAmounts.push({ amount, unit });
      parts.push(formatBaseAmount(amount, unit));
    }

    result.push({
      key,
      name: group.name,
      displayAmount: parts.join(" + "),
      rawAmounts,
      sources: group.sources,
    });
  }

  // 把有明确重量的主料排在前面，“适量”的调料排在后面
  return result.sort((a, b) => {
    const aHasNum = a.rawAmounts.some((r) => r.amount !== null);
    const bHasNum = b.rawAmounts.some((r) => r.amount !== null);
    if (aHasNum && !bHasNum) return -1;
    if (!aHasNum && bHasNum) return 1;
    return a.name.localeCompare(b.name, "zh-CN");
  });
}
