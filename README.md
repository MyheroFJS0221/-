# 🍱 小家食堂 · 日式手账风家庭点菜本

一个专门为自己小家和朋友打造的**日式手账风点菜网站**（Next.js + Supabase + Vercel，免费零运维）。

## 核心功能

- **朋友手机点菜（首页 `/`）**：免注册直接打开点菜，左侧手账书签分类、右侧拍立得风菜品卡片、点击查看菜谱与所用食材，选好后填昵称/人数/忌口一键下单，并生成可复制发微信的回执卡片。
- **手机端上传菜品与食材重量（大厨后台 `/admin`）**：
  - 支持直接调起手机相机拍照或从相册选图，**浏览器端自动压缩（5MB → ~200KB）**，上传飞快且省空间。
  - 同步录入每道菜的**材料与重量**（如 `五花肉 500g`、`鸡蛋 3个`、`盐 适量`）及备菜备注。
  - 随时新增/删除菜品分类，控制菜品上架/下架。
- **自动汇总买菜清单**：朋友点完一桌菜后，后台勾选订单即可**自动合并同名食材并换算总重量**（如 `kg/斤` 自动折算 `g` 合并），带打勾勾选框和一键复制功能，逛菜市场/超市超级方便。
- **开箱即用体验模式**：未配置 Supabase 时自动进入本地体验模式，配置环境变量后无缝切换云端同步。

---

## 本地运行体验

```bash
npm install
npm run dev
```

打开浏览器访问 `http://localhost:3000` 即可体验：
- 点菜首页：`http://localhost:3000`
- 大厨后台：`http://localhost:3000/admin`（默认暗号：`123456`）

---

## 5 分钟免费上线部署指南（Supabase + Vercel）

### 第一步：准备 Supabase 数据库与图床（免费）

1. 注册并登录 [Supabase](https://supabase.com/)，点击 **New Project** 创建一个新项目（地区推荐选 `Singapore` 或 `Northeast Asia (Tokyo)`）。
2. 进入项目左侧 **SQL Editor**，点击 **New query**，将本仓库中 `supabase/schema.sql` 的全部内容粘贴进去，点击 **Run** 执行。
   - 这会自动建好分类、菜品、食材、订单 5 张表，并自动创建公开可读的 `dish-images` 图片存储桶和默认分类。
3. 进入 **Project Settings → API**，记录以下 3 个值：
   - `Project URL` → 对应 `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` key → 对应 `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role secret` key → 对应 `SUPABASE_SERVICE_ROLE_KEY`（仅存服务端，不要泄露）

> 本地联调时，复制 `.env.example` 为 `.env.local` 并填入上述配置即可。

### 第二步：免费部署到 Vercel

1. 将本项目代码推送到你的 GitHub 仓库。
2. 登录 [Vercel](https://vercel.com/)，点击 **Add New → Project**，导入你的 GitHub 仓库。
3. 在 **Environment Variables** 中添加以下环境变量：
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `ADMIN_PASSCODE`（改成你自己喜欢的后台暗号，例如 `889900`）
   - `NEXT_PUBLIC_KITCHEN_NAME`（可选，例如 `阿明与小美的小食堂`）
   - `NEXT_PUBLIC_KITCHEN_SUBTITLE`（可选，例如 `欢迎常来我家蹭饭呀`）
4. 点击 **Deploy**，等待约 1 分钟即可获得专属网址！

> **国内访问小贴士**：Vercel 默认的 `*.vercel.app` 域名在国内有时较慢，买一个几十元/年的个人域名并在 Vercel 中绑定（Custom Domain）后，微信里发给朋友点开会顺畅很多。

### 第三步：添加到手机桌面（像原生 App 一样用）

- **iPhone (Safari)**：打开你的网站 → 点击底部「分享」按钮 → 选择「添加到主屏幕」。
- **Android (Chrome / Edge)**：打开你的网站 → 点击右上角菜单 → 选择「添加到主屏幕 / 安装应用」。

以后做完拿手新菜，直接点桌面上的「小家食堂」图标 → 右上角「大厨后台」→ 随手拍照上传并记录食材重量即可！
