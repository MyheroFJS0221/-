import type { Metadata, Viewport } from "next";
import "./globals.css";

const kitchenName = process.env.NEXT_PUBLIC_KITCHEN_NAME || "小家食堂";
const kitchenSubtitle =
  process.env.NEXT_PUBLIC_KITCHEN_SUBTITLE ||
  "今天想吃点什么呀 · 欢迎来我家蹭饭";

export const metadata: Metadata = {
  title: `${kitchenName} · 居家手账点菜本`,
  description: kitchenSubtitle,
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: kitchenName,
  },
  icons: {
    icon: "/icon.svg",
    apple: "/icon.svg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#F8F4EC",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="antialiased selection:bg-[#f3e2b3] selection:text-[#3d3127]">
        {children}
      </body>
    </html>
  );
}
