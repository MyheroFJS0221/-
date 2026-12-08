import { Category, Dish, Order } from "./types";

/**
 * 生成温馨日式手账水彩卡片风的本地 SVG 插画封面，保证离线/首次打开无裂图
 */
function makeJournalIllustration(
  bg1: string,
  bg2: string,
  accent: string,
  emoji: string,
  subtitle: string
): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="450" viewBox="0 0 600 450">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${bg1}"/>
        <stop offset="100%" stop-color="${bg2}"/>
      </linearGradient>
    </defs>
    <rect width="600" height="450" fill="url(#g)"/>
    <circle cx="300" cy="205" r="118" fill="#fffdf8" fill-opacity="0.72" stroke="${accent}" stroke-width="2" stroke-dasharray="6 6"/>
    <circle cx="300" cy="205" r="95" fill="${accent}" fill-opacity="0.12"/>
    <text x="300" y="228" font-size="88" text-anchor="middle">${emoji}</text>
    <text x="300" y="368" font-family="serif" font-size="22" fill="#5c4b3b" fill-opacity="0.82" text-anchor="middle" letter-spacing="4">${subtitle}</text>
    <rect x="24" y="24" width="552" height="402" rx="14" fill="none" stroke="${accent}" stroke-opacity="0.28" stroke-width="2"/>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const DEMO_CATEGORIES: Category[] = [
  { id: "cat-1", name: "招牌硬菜", icon: "🍲", sort_order: 1 },
  { id: "cat-2", name: "家常小炒", icon: "🍳", sort_order: 2 },
  { id: "cat-3", name: "爽口凉菜", icon: "🥗", sort_order: 3 },
  { id: "cat-4", name: "暖心汤羹", icon: "🥣", sort_order: 4 },
  { id: "cat-5", name: "主食点心", icon: "🍚", sort_order: 5 },
  { id: "cat-6", name: "特调饮品", icon: "🍵", sort_order: 6 },
];

export const DEMO_DISHES: Dish[] = [
  {
    id: "dish-1",
    category_id: "cat-1",
    name: "外婆秘制红烧肉",
    description: "慢炖一小时，琥珀色糖色挂满五花肉，肥而不腻、拌米饭能吃两大碗。",
    image_url: makeJournalIllustration("#f7e7d8", "#edd2bc", "#b86b4b", "🍖", "HOMEMADE BRAISED PORK"),
    tags: ["招牌必点", "下饭神器", "不辣"],
    cook_time: 60,
    is_available: true,
    sort_order: 1,
    ingredients: [
      { id: "i1", name: "五花肉", amount: 500, unit: "g", note: "选三层肥瘦相间" },
      { id: "i2", name: "鹌鹑蛋", amount: 12, unit: "个", note: "提前煮熟剥壳" },
      { id: "i3", name: "冰糖", amount: 30, unit: "g", note: "炒糖色用" },
      { id: "i4", name: "生姜", amount: 20, unit: "g", note: "切片" },
      { id: "i5", name: "小葱", amount: 2, unit: "根", note: "打结" },
      { id: "i6", name: "生抽", amount: 2, unit: "勺" },
      { id: "i7", name: "料酒", amount: 2, unit: "勺" },
    ],
  },
  {
    id: "dish-2",
    category_id: "cat-1",
    name: "日式寿喜锅",
    description: "满满一锅肥牛、嫩豆腐、香菇与娃娃菜，沾无菌蛋液，冬天聚餐幸福感拉满。",
    image_url: makeJournalIllustration("#f3ead8", "#e6d7bb", "#8c6d46", "🍲", "WINTER SUKIYAKI"),
    tags: ["招牌必点", "不辣"],
    cook_time: 30,
    is_available: true,
    sort_order: 2,
    ingredients: [
      { id: "i8", name: "肥牛卷", amount: 400, unit: "g" },
      { id: "i9", name: "嫩豆腐", amount: 1, unit: "盒", note: "煎至两面金黄" },
      { id: "i10", name: "娃娃菜", amount: 250, unit: "g" },
      { id: "i11", name: "鲜香菇", amount: 150, unit: "g", note: "切十字花刀" },
      { id: "i12", name: "魔芋丝", amount: 200, unit: "g" },
      { id: "i13", name: "无菌鸡蛋", amount: 4, unit: "个" },
      { id: "i14", name: "寿喜锅底料", amount: 150, unit: "ml" },
    ],
  },
  {
    id: "dish-3",
    category_id: "cat-2",
    name: "番茄滑蛋牛肉",
    description: "酸甜多汁的沙瓤番茄裹着嫩滑牛肉与溏心炒蛋，大人小孩都抢着吃。",
    image_url: makeJournalIllustration("#fae4dc", "#f2cbc0", "#c65d47", "🍅", "TOMATO BEEF & EGG"),
    tags: ["下饭神器", "快手菜"],
    cook_time: 18,
    is_available: true,
    sort_order: 1,
    ingredients: [
      { id: "i15", name: "牛里脊", amount: 250, unit: "g", note: "逆纹切薄片" },
      { id: "i16", name: "番茄", amount: 3, unit: "个", note: "去皮切块" },
      { id: "i17", name: "鸡蛋", amount: 3, unit: "个" },
      { id: "i18", name: "小葱", amount: 1, unit: "根", note: "切葱花" },
      { id: "i19", name: "玉米淀粉", amount: 1, unit: "勺", note: "腌牛肉用" },
    ],
  },
  {
    id: "dish-4",
    category_id: "cat-2",
    name: "蒜蓉清炒西兰花",
    description: "翠绿脆嫩、蒜香浓郁，每顿大餐不可或缺的清爽蔬菜担当。",
    image_url: makeJournalIllustration("#e7f0e4", "#d3e3ce", "#5c7d56", "🥦", "GARLIC BROCCOLI"),
    tags: ["清淡健康", "快手菜", "不辣"],
    cook_time: 10,
    is_available: true,
    sort_order: 2,
    ingredients: [
      { id: "i20", name: "西兰花", amount: 350, unit: "g", note: "切小朵焯水" },
      { id: "i21", name: "大蒜", amount: 25, unit: "g", note: "切蒜末" },
      { id: "i22", name: "蚝油", amount: 1, unit: "勺" },
      { id: "i23", name: "盐", amount: null, unit: "适量" },
    ],
  },
  {
    id: "dish-5",
    category_id: "cat-3",
    name: "手拍酸辣黄瓜",
    description: "清脆解腻，淋上现泼热油蒜末和小米辣，开胃第一名。",
    image_url: makeJournalIllustration("#e4efe6", "#cfe2d4", "#4f7a5a", "🥒", "SMASHED CUCUMBER"),
    tags: ["微辣", "快手菜"],
    cook_time: 10,
    is_available: true,
    sort_order: 1,
    ingredients: [
      { id: "i24", name: "黄瓜", amount: 2, unit: "根" },
      { id: "i25", name: "大蒜", amount: 15, unit: "g" },
      { id: "i26", name: "小米辣", amount: 2, unit: "个" },
      { id: "i27", name: "香醋", amount: 2, unit: "勺" },
      { id: "i28", name: "香菜", amount: 1, unit: "把" },
    ],
  },
  {
    id: "dish-6",
    category_id: "cat-4",
    name: "玉米胡萝卜排骨汤",
    description: "清甜滋润、不用放味精也鲜掉眉毛，饭前喝一碗暖到胃里。",
    image_url: makeJournalIllustration("#f8efd9", "#efe0be", "#b58b3c", "🥣", "CORN & PORK RIB SOUP"),
    tags: ["清淡健康", "不辣"],
    cook_time: 50,
    is_available: true,
    sort_order: 1,
    ingredients: [
      { id: "i29", name: "猪肋排", amount: 500, unit: "g", note: "冷水焯血沫" },
      { id: "i30", name: "甜玉米", amount: 2, unit: "根", note: "切段" },
      { id: "i31", name: "胡萝卜", amount: 1, unit: "根", note: "滚刀块" },
      { id: "i32", name: "生姜", amount: 15, unit: "g" },
      { id: "i33", name: "盐", amount: null, unit: "适量" },
    ],
  },
  {
    id: "dish-7",
    category_id: "cat-5",
    name: "日式玉子烧饭团",
    description: "海苔包着温热软糯的米饭和香甜蛋卷，配热菜或单吃都很治愈。",
    image_url: makeJournalIllustration("#f5efe5", "#e8dfd0", "#7d6852", "🍙", "ONIGIRI & TAMAGOYAKI"),
    tags: ["不辣", "快手菜"],
    cook_time: 15,
    is_available: true,
    sort_order: 1,
    ingredients: [
      { id: "i34", name: "大米", amount: 300, unit: "g" },
      { id: "i35", name: "鸡蛋", amount: 3, unit: "个" },
      { id: "i36", name: "海苔片", amount: 4, unit: "片" },
      { id: "i37", name: "肉松", amount: 40, unit: "g" },
    ],
  },
  {
    id: "dish-8",
    category_id: "cat-6",
    name: "手打青提茉莉冷泡茶",
    description: "当季脆青提捣出果香，冲入隔夜冷泡茉莉绿茶，解腻又清爽。",
    image_url: makeJournalIllustration("#eaf2e3", "#d8e7cb", "#6b8e4e", "🍵", "GRAPE JASMINE TEA"),
    tags: ["季节限定", "清淡健康"],
    cook_time: 8,
    is_available: true,
    sort_order: 1,
    ingredients: [
      { id: "i38", name: "阳光玫瑰青提", amount: 200, unit: "g" },
      { id: "i39", name: "茉莉绿茶包", amount: 2, unit: "袋" },
      { id: "i40", name: "冰块", amount: 150, unit: "g" },
      { id: "i41", name: "青柠", amount: 1, unit: "个", note: "切片装饰" },
    ],
  },
];

export const DEMO_ORDERS: Order[] = [
  {
    id: "order-demo-1",
    guest_name: "阿林 & 小雨",
    diners_count: 4,
    meal_date: "本周六晚 18:30",
    note: "不吃香菜，微辣就可以，带一瓶气泡水过来！",
    status: "pending",
    created_at: new Date().toISOString(),
    items: [
      {
        id: "oi-1",
        dish_id: "dish-1",
        dish_name: "外婆秘制红烧肉",
        dish_image: DEMO_DISHES[0].image_url,
        quantity: 1,
        ingredients_snapshot: DEMO_DISHES[0].ingredients,
      },
      {
        id: "oi-2",
        dish_id: "dish-3",
        dish_name: "番茄滑蛋牛肉",
        dish_image: DEMO_DISHES[2].image_url,
        quantity: 1,
        ingredients_snapshot: DEMO_DISHES[2].ingredients,
      },
      {
        id: "oi-3",
        dish_id: "dish-4",
        dish_name: "蒜蓉清炒西兰花",
        dish_image: DEMO_DISHES[3].image_url,
        quantity: 1,
        ingredients_snapshot: DEMO_DISHES[3].ingredients,
      },
      {
        id: "oi-4",
        dish_id: "dish-6",
        dish_name: "玉米胡萝卜排骨汤",
        dish_image: DEMO_DISHES[5].image_url,
        quantity: 1,
        ingredients_snapshot: DEMO_DISHES[5].ingredients,
      },
    ],
  },
];
