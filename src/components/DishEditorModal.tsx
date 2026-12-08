"use client";

import React, { useRef, useState } from "react";
import {
  Camera,
  Image as ImageIcon,
  Plus,
  Trash2,
  X,
  Loader2,
  Sparkles,
} from "lucide-react";
import { compressImage } from "@/lib/image-compress";
import { uploadDishImage } from "@/lib/store";
import {
  Category,
  COMMON_TAGS,
  COMMON_UNITS,
  Dish,
  Ingredient,
} from "@/lib/types";

interface DishEditorModalProps {
  mode: "supabase" | "demo";
  passcode: string;
  categories: Category[];
  initialDish?: Dish | null;
  onClose: () => void;
  onSave: (dish: Omit<Dish, "id"> & { id?: string }) => Promise<void>;
}

const QUICK_INGREDIENTS: { name: string; amount: number | null; unit: string }[] = [
  { name: "五花肉", amount: 500, unit: "g" },
  { name: "鸡胸肉", amount: 300, unit: "g" },
  { name: "鸡蛋", amount: 3, unit: "个" },
  { name: "大蒜", amount: 20, unit: "g" },
  { name: "生姜", amount: 15, unit: "g" },
  { name: "小葱", amount: 2, unit: "根" },
  { name: "生抽", amount: 2, unit: "勺" },
  { name: "盐", amount: null, unit: "适量" },
];

export default function DishEditorModal({
  mode,
  passcode,
  categories,
  initialDish,
  onClose,
  onSave,
}: DishEditorModalProps) {
  const [name, setName] = useState(initialDish?.name || "");
  const [categoryId, setCategoryId] = useState<string>(
    initialDish?.category_id || categories[0]?.id || ""
  );
  const [description, setDescription] = useState(
    initialDish?.description || ""
  );
  const [imageUrl, setImageUrl] = useState(initialDish?.image_url || "");
  const [cookTime, setCookTime] = useState<string>(
    String(initialDish?.cook_time ?? 20)
  );
  const [isAvailable, setIsAvailable] = useState(
    initialDish?.is_available !== false
  );
  const [tags, setTags] = useState<string[]>(initialDish?.tags || []);
  const [customTag, setCustomTag] = useState("");
  const [ingredients, setIngredients] = useState<Ingredient[]>(
    initialDish?.ingredients?.length
      ? initialDish.ingredients.map((i) => ({ ...i }))
      : [{ name: "", amount: 200, unit: "g", note: "" }]
  );

  const [uploading, setUploading] = useState(false);
  const [uploadTip, setUploadTip] = useState("");
  const [saving, setSaving] = useState(false);

  const albumInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawFile = e.target.files?.[0];
    e.target.value = "";
    if (!rawFile) return;

    setUploading(true);
    setUploadTip("正在压缩图片...");
    try {
      const beforeKB = Math.round(rawFile.size / 1024);
      const compressed = await compressImage(rawFile, {
        maxWidth: 1080,
        quality: 0.82,
      });
      const afterKB = Math.round(compressed.file.size / 1024);
      setUploadTip(
        mode === "supabase"
          ? `已压缩 (${beforeKB}KB → ${afterKB}KB)，上传云端中...`
          : `已压缩 (${beforeKB}KB → ${afterKB}KB)`
      );
      const url = await uploadDishImage(mode, passcode, compressed);
      setImageUrl(url);
      setUploadTip(`上传完成（${beforeKB}KB → ${afterKB}KB）`);
    } catch (err) {
      setUploadTip("");
      alert(err instanceof Error ? err.message : "图片处理失败");
    } finally {
      setUploading(false);
    }
  };

  const toggleTag = (tag: string) => {
    setTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const addCustomTag = () => {
    const clean = customTag.trim();
    if (!clean) return;
    if (!tags.includes(clean)) {
      setTags((prev) => [...prev, clean]);
    }
    setCustomTag("");
  };

  const updateIngredient = (
    index: number,
    patch: Partial<Ingredient>
  ) => {
    setIngredients((prev) =>
      prev.map((item, idx) => {
        if (idx !== index) return item;
        const next = { ...item, ...patch };
        if (patch.unit === "适量") {
          next.amount = null;
        }
        return next;
      })
    );
  };

  const addIngredientRow = (preset?: {
    name: string;
    amount: number | null;
    unit: string;
  }) => {
    setIngredients((prev) => {
      // 如果最后一行是空行，且点了快捷填充，直接覆盖空行
      if (
        preset &&
        prev.length > 0 &&
        !prev[prev.length - 1].name.trim()
      ) {
        const copy = [...prev];
        copy[copy.length - 1] = {
          name: preset.name,
          amount: preset.amount,
          unit: preset.unit,
          note: "",
        };
        return copy;
      }
      return [
        ...prev,
        preset
          ? { name: preset.name, amount: preset.amount, unit: preset.unit, note: "" }
          : { name: "", amount: 100, unit: "g", note: "" },
      ];
    });
  };

  const removeIngredientRow = (index: number) => {
    setIngredients((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      alert("请填写菜品名称哦～");
      return;
    }

    const cleanedIngredients = ingredients
      .filter((i) => i.name.trim())
      .map((i) => ({
        name: i.name.trim(),
        amount:
          i.unit === "适量" || i.amount === null || Number.isNaN(Number(i.amount))
            ? null
            : Number(i.amount),
        unit: i.unit || "g",
        note: (i.note || "").trim(),
      }));

    const parsedCookTime = Number(cookTime);

    setSaving(true);
    try {
      await onSave({
        id: initialDish?.id,
        category_id: categoryId || null,
        name: name.trim(),
        description: description.trim(),
        image_url: imageUrl,
        tags,
        cook_time:
          Number.isFinite(parsedCookTime) && parsedCookTime >= 1
            ? Math.round(parsedCookTime)
            : 20,
        is_available: isAvailable,
        sort_order: initialDish?.sort_order ?? 0,
        ingredients: cleanedIngredients,
      });
      onClose();
    } catch (err) {
      alert(err instanceof Error ? err.message : "保存失败");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#2c2219]/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="bg-[#fffdf9] w-full sm:max-w-xl rounded-t-3xl sm:rounded-3xl border border-[#e3d5be] shadow-2xl max-h-[92dvh] flex flex-col overflow-hidden"
      >
        {/* 顶部标题 */}
        <div className="px-5 py-3.5 border-b border-dashed border-[#e2d3bc] bg-[#faf5eb] flex items-center justify-between shrink-0">
          <div>
            <h3 className="font-journal text-lg font-bold text-[#3d3127]">
              {initialDish ? "编辑菜谱手账" : "记录一道新拿手菜"}
            </h3>
            <p className="text-[11px] text-[#8d7c69]">
              手机拍照会自动压缩上传，同步记好食材和重量
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-[#efe6d5] text-[#7e6e5d]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 表单滚动体 */}
        <div className="p-5 overflow-y-auto space-y-5">
          {/* 1. 菜品图片上传区（手机端支持直接拍照 / 相册选图） */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-[#5c4b3b]">
              菜品实拍图
            </label>
            <div className="flex items-center gap-3.5">
              <div className="polaroid-frame w-28 h-28 rounded-xl shrink-0 overflow-hidden relative bg-[#f5ede0]">
                {imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={imageUrl}
                    alt="菜品预览"
                    className="w-full h-full object-cover rounded-lg"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-[#a69583] text-xs gap-1">
                    <ImageIcon className="w-6 h-6" />
                    <span>暂无照片</span>
                  </div>
                )}
                {uploading && (
                  <div className="absolute inset-0 bg-[#3d3127]/55 flex items-center justify-center text-white">
                    <Loader2 className="w-6 h-6 animate-spin" />
                  </div>
                )}
              </div>

              <div className="flex-1 space-y-2">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => cameraInputRef.current?.click()}
                    className="px-3.5 py-2 rounded-xl bg-[#c85a3f] text-white text-xs font-medium inline-flex items-center gap-1.5 active:scale-95 transition disabled:opacity-50"
                  >
                    <Camera className="w-4 h-4" />
                    <span>手机拍照</span>
                  </button>
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => albumInputRef.current?.click()}
                    className="px-3.5 py-2 rounded-xl bg-[#faf6ee] border border-[#dccab0] text-[#5c4b3b] text-xs font-medium inline-flex items-center gap-1.5 active:scale-95 transition disabled:opacity-50"
                  >
                    <ImageIcon className="w-4 h-4" />
                    <span>相册选图</span>
                  </button>
                  {imageUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setImageUrl("");
                        setUploadTip("");
                      }}
                      className="px-2.5 py-2 rounded-xl text-xs text-[#a36353] hover:bg-[#f7e4de]"
                    >
                      清除
                    </button>
                  )}
                </div>

                {/* 隐藏文件输入框 */}
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileSelected}
                  className="hidden"
                />
                <input
                  ref={albumInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileSelected}
                  className="hidden"
                />

                {uploadTip ? (
                  <p className="text-[11px] text-[#5e7f57]">{uploadTip}</p>
                ) : (
                  <p className="text-[11px] text-[#9b8a77]">
                    会自动压缩到约 200KB，省流量且朋友打开秒加载
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* 2. 基本信息 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#5c4b3b] mb-1">
                菜品名称 <span className="text-[#c85a3f]">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="例如：外婆秘制红烧肉"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#faf6ee] border border-[#e2d4be] text-sm focus:outline-none focus:border-[#c85a3f]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5c4b3b] mb-1">
                所属分类
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#faf6ee] border border-[#e2d4be] text-sm focus:outline-none focus:border-[#c85a3f]"
              >
                <option value="">未分类</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.icon} {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5c4b3b] mb-1">
                预计制作时间（分钟）
              </label>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={480}
                value={cookTime}
                placeholder="20"
                onChange={(e) => setCookTime(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#faf6ee] border border-[#e2d4be] text-sm focus:outline-none focus:border-[#c85a3f]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#5c4b3b] mb-1">
                一句话介绍 / 馋人描述
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="说说这道菜的风味、口感或小故事..."
                className="w-full px-3.5 py-2 rounded-xl bg-[#faf6ee] border border-[#e2d4be] text-sm focus:outline-none focus:border-[#c85a3f] resize-none"
              />
            </div>
          </div>

          {/* 3. 口味与特色标签 */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-[#5c4b3b]">
              口味贴纸标签
            </label>
            <div className="flex flex-wrap gap-1.5">
              {COMMON_TAGS.map((tag) => {
                const active = tags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className={`px-2.5 py-1 rounded-lg text-xs border transition ${
                      active
                        ? "bg-[#c85a3f] border-[#c85a3f] text-white"
                        : "bg-[#faf6ee] border-[#e2d4be] text-[#6d5c4b]"
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
              {tags
                .filter((t) => !(COMMON_TAGS as readonly string[]).includes(t))
                .map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className="px-2.5 py-1 rounded-lg text-xs bg-[#5e7f57] border border-[#5e7f57] text-white"
                  >
                    {tag} ×
                  </button>
                ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={customTag}
                onChange={(e) => setCustomTag(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addCustomTag();
                  }
                }}
                placeholder="自定义标签（如：酸甜口、空气炸锅）"
                className="flex-1 px-3 py-1.5 rounded-xl bg-[#faf6ee] border border-[#e2d4be] text-xs focus:outline-none focus:border-[#c85a3f]"
              />
              <button
                type="button"
                onClick={addCustomTag}
                className="px-3 py-1.5 rounded-xl bg-[#efe6d5] text-[#5c4b3b] text-xs font-medium"
              >
                添加
              </button>
            </div>
          </div>

          {/* 4. 食材与重量录入（核心功能） */}
          <div className="space-y-3 pt-2 border-t border-dashed border-[#e5d8c2]">
            <div className="flex items-center justify-between">
              <div>
                <label className="block text-sm font-journal font-bold text-[#3d3127]">
                  🥕 所需材料与重量
                </label>
                <p className="text-[11px] text-[#8d7c69]">
                  朋友点完菜后，系统会根据这里自动合并算出总买菜重量
                </p>
              </div>
              <button
                type="button"
                onClick={() => addIngredientRow()}
                className="px-2.5 py-1.5 rounded-xl bg-[#e6efe2] border border-[#c8dcc0] text-[#476841] text-xs font-medium inline-flex items-center gap-1 active:scale-95 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>加一行</span>
              </button>
            </div>

            {/* 手机端快捷食材点选 */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              <span className="text-[10px] text-[#9b8a77] shrink-0 inline-flex items-center gap-0.5">
                <Sparkles className="w-3 h-3" /> 快捷填入:
              </span>
              {QUICK_INGREDIENTS.map((q) => (
                <button
                  key={q.name}
                  type="button"
                  onClick={() => addIngredientRow(q)}
                  className="shrink-0 px-2 py-1 rounded-lg bg-[#f6efe2] hover:bg-[#eee2ce] border border-[#e5d8c2] text-[11px] text-[#6a5948]"
                >
                  +{q.name}
                </button>
              ))}
            </div>

            {/* 食材输入行 */}
            <div className="space-y-2.5">
              {ingredients.map((ing, idx) => (
                <div
                  key={idx}
                  className="p-2.5 rounded-xl bg-[#faf6ee] border border-[#e6dac6] space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={ing.name}
                      onChange={(e) =>
                        updateIngredient(idx, { name: e.target.value })
                      }
                      placeholder="食材名（如五花肉）"
                      className="flex-1 min-w-0 px-2.5 py-2 rounded-lg bg-white border border-[#e2d4be] text-sm focus:outline-none focus:border-[#c85a3f]"
                    />
                    <input
                      type="number"
                      step="any"
                      min={0}
                      disabled={ing.unit === "适量"}
                      value={ing.amount === null ? "" : ing.amount}
                      onChange={(e) =>
                        updateIngredient(idx, {
                          amount:
                            e.target.value === ""
                              ? null
                              : Number(e.target.value),
                        })
                      }
                      placeholder={ing.unit === "适量" ? "—" : "重量"}
                      className="w-20 px-2.5 py-2 rounded-lg bg-white border border-[#e2d4be] text-sm text-center disabled:bg-[#f2ece1] focus:outline-none focus:border-[#c85a3f]"
                    />
                    <select
                      value={ing.unit}
                      onChange={(e) =>
                        updateIngredient(idx, { unit: e.target.value })
                      }
                      className="w-20 px-2 py-2 rounded-lg bg-white border border-[#e2d4be] text-sm focus:outline-none focus:border-[#c85a3f]"
                    >
                      {COMMON_UNITS.map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => removeIngredientRow(idx)}
                      className="p-1.5 text-[#a68c7c] hover:text-[#c85a3f]"
                      aria-label="删除食材"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <input
                    type="text"
                    value={ing.note || ""}
                    onChange={(e) =>
                      updateIngredient(idx, { note: e.target.value })
                    }
                    placeholder="可选备菜小贴士（如：切小块、提前泡发）"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white/80 border border-[#ebe0ce] text-xs text-[#6e5e4e] placeholder:text-[#b7a796] focus:outline-none focus:border-[#c85a3f]"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* 5. 是否上架 */}
          <label className="flex items-center justify-between p-3 rounded-xl bg-[#faf6ee] border border-[#e6dac6] cursor-pointer">
            <div>
              <p className="text-sm font-medium text-[#3d3127]">
                在菜单中上架展示
              </p>
              <p className="text-[11px] text-[#8d7c69]">
                关闭后朋友点菜页面暂时看不到这道菜
              </p>
            </div>
            <input
              type="checkbox"
              checked={isAvailable}
              onChange={(e) => setIsAvailable(e.target.checked)}
              className="w-5 h-5 accent-[#5e7f57]"
            />
          </label>
        </div>

        {/* 底部保存栏 */}
        <div className="p-4 border-t border-[#ebe0ce] bg-[#faf5eb] flex gap-2.5 safe-bottom-sheet shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-[#d8c6ac] bg-white text-sm text-[#5c4b3b]"
          >
            取消
          </button>
          <button
            type="submit"
            disabled={saving || uploading}
            className="flex-1 py-2.5 rounded-xl bg-[#c85a3f] text-white font-journal font-bold text-sm shadow-[0_3px_10px_rgba(200,90,63,0.3)] disabled:opacity-50"
          >
            {saving ? "正在写入手账..." : "保存菜品与食材"}
          </button>
        </div>
      </form>
    </div>
  );
}
