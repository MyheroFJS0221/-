import { NextResponse } from "next/server";
import {
  createAdminSupabase,
  isSupabaseConfigured,
  verifyAdminHeader,
} from "@/lib/supabase";

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "本地模式无需调用" }, { status: 400 });
  }
  if (!verifyAdminHeader(request)) {
    return NextResponse.json({ error: "大厨口令不正确" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "请选择图片文件" }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
    const filename = `dishes/${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 8)}.${ext}`;

    const supabase = createAdminSupabase();
    const { error: uploadErr } = await supabase.storage
      .from("dish-images")
      .upload(filename, buffer, {
        contentType: file.type || "image/jpeg",
        upsert: false,
      });

    if (uploadErr) throw uploadErr;

    const { data: urlData } = supabase.storage
      .from("dish-images")
      .getPublicUrl(filename);

    return NextResponse.json({ url: urlData.publicUrl });
  } catch (error) {
    console.error("POST /api/admin/upload error:", error);
    return NextResponse.json(
      { error: "图片上传失败，请确认 Supabase 中已创建 dish-images 存储桶" },
      { status: 500 }
    );
  }
}
