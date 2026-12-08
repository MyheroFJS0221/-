/**
 * 前端自动压缩手机相册/相机图片：
 * 将 5~10MB 的手机原图压缩为宽不超过 1080px 的清晰 JPEG（约 150~300KB）
 * 兼顾手机上传速度与 Supabase 免费存储空间
 */
export async function compressImage(
  file: File,
  options: { maxWidth?: number; quality?: number } = {}
): Promise<{ file: File; dataUrl: string }> {
  const { maxWidth = 1080, quality = 0.82 } = options;

  const dataUrlOriginal = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("读取图片失败"));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("解析图片失败"));
    image.src = dataUrlOriginal;
  });

  let { width, height } = img;
  if (width > maxWidth) {
    height = Math.round((height * maxWidth) / width);
    width = maxWidth;
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("浏览器不支持图片压缩");
  }

  // 填充柔和纸张底色防止透明 PNG 转 JPEG 变黑
  ctx.fillStyle = "#faf6ef";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  const compressedDataUrl = canvas.toDataURL("image/jpeg", quality);
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("压缩图片失败"))),
      "image/jpeg",
      quality
    );
  });

  const safeName = file.name.replace(/\.[^.]+$/, "") + ".jpg";
  const compressedFile = new File([blob], safeName, { type: "image/jpeg" });

  return { file: compressedFile, dataUrl: compressedDataUrl };
}
