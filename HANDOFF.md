# 交接文档：个人作品站（给缪斯）

> 目标：接手的人不用先问原作者，也能知道源码在哪、页面怎么改、留言后台怎么工作、怎么重新部署，以及哪些地方不能碰。

## 0. 三句话版本

- **源码**：GitHub 公开仓库 `jpruby0127/solo-dev-portfolio`；本机目录 `~/Documents/Qoder/2026-10-27/37fcd3e9`。
- **改版**：页面和视觉只改 `web/`；留言逻辑改 `functions/routes.mjs`；不要碰 `functions/_qoder/` 和 `.qoder.site`。
- **发布**：本地 `npm run dev` + `npm test` 验证 → 在 Qoder Sites 沿用现有项目发布 → 检查首页、`/admin.html` 和 `/api/health`。

---

## 1. 现在的状态

| 项目 | 当前值 |
| --- | --- |
| 线上站点 | <https://solo-fullstack-juwq2q96p45.qoder.zone> |
| 源码仓库 | <https://github.com/jpruby0127/solo-dev-portfolio> |
| 默认分支 | `main` |
| 许可证 | MIT |
| 前端形态 | 纯静态 HTML/CSS/JS，无构建步骤 |
| 后端形态 | Qoder Sites Edge Function（Deno）+ PostgreSQL |
| 留言后台 | 已启用；`ADMIN_PASSCODE` 已同步，未带密码访问管理接口返回 `401` |
| 图片比例修复 | 已上线；`styles.css` 顶部有全局 `img { height: auto; }` |

这次交付**没有改线上代码**，所以不需要为了交接再发布一次。等缪斯改完内容后，按第 9 节重新部署。

---

## 2. 源码在哪里

### 远程仓库

```bash
git clone git@github.com:jpruby0127/solo-dev-portfolio.git
# 或
git clone https://github.com/jpruby0127/solo-dev-portfolio.git
```

仓库是公开的，可以直接 fork；MIT 许可证允许修改和商用。

### 本机目录

```text
/Users/jpruby/Documents/Qoder/2026-10-27/37fcd3e9
```

### 目录职责

| 路径 | 作用 | 是否发布 |
| --- | --- | --- |
| `web/` | 站点静态文件，**发布目录** | 是 |
| `functions/index.ts` | Qoder Sites 的 Deno 入口 | 是（平台构建） |
| `functions/routes.mjs` | 留言业务路由，可在 Node 中复用 | 是（被入口引用） |
| `dev/` | 本地预览、内存数据库、路由测试 | 否 |
| `docs/preview.jpg` | README 首页预览图 | 否 |
| `.qoder.site` | Qoder 生成的部署描述文件，含云资源信息 | **否，已在 `.gitignore` 排除** |
| `functions/_qoder/` | Qoder 部署时注入的运行时，本地不存在 | **否，永远不要手写或提交** |

---

## 3. 这个站点的特点

### 页面

- 4 个主页面：首页、关于、服务与报价、联系。
- 3 个作品详情页：食光记打卡、运营管理后台、UI 设计系统。
- 1 个受密码保护的留言收件箱：`/admin.html`。
- 全部响应式，手机端优先；导航在窄屏折叠，图片画廊横向滚动。

### 视觉

- 暗黑玻璃拟态（glassmorphism）+ 紫/青渐变光斑。
- CSS 变量统一管理颜色、圆角、字体、间距。
- 滚动入场动画（`IntersectionObserver` + `.animate-in`）。
- 案例页包含 iOS 暗黑/白天双主题截图、4 套贴纸模板、Web 版浏览器窗口、小程序码和宣传海报。

### 留言系统

- 联系页是真实表单，提交写入数据库，不是假成功。
- 服务端做字段清洗、长度限制、16 KiB 请求体上限、蜜罐字段、按 IP/实例的尽力限流。
- 管理密码只放在站点环境变量，不进前端、不进仓库。
- 收件箱支持查看、复制联系方式、删除；访客内容用 `textContent` 渲染。
- 管理接口未带密码返回 `401`，服务端未配置密码返回 `503`。

### 工程

- 无框架、无打包器、无第三方依赖；Node 20+ 即可本地跑。
- 自带本地预览服务器和留言路由测试，不需要云端凭据。
- 图片统一保持原始宽高比，避免 HTML `width`/`height` 属性在 CSS 限宽时把图片拉变形。
- README 覆盖运行、API、数据库、部署、改造清单和安全边界。
- MIT 许可证，适合作为模板二次开发。

---

## 4. 页面与文件

| 文件 | 说明 |
| --- | --- |
| `web/index.html` | 首页：定位、数据栏、作品列表、能力矩阵、流程、FAQ、转化入口 |
| `web/about.html` | 关于页：个人介绍、技术栈 |
| `web/services.html` | 服务与报价：三类套餐、对比表、合作流程 |
| `web/contact.html` | 联系页：真实留言表单 + 状态反馈 |
| `web/work-shiguangji.html` | 食光记案例：双主题截图、贴纸、Web 版、小程序码、海报 |
| `web/work-admin.html` | 运营后台案例：长截图预览、能力说明 |
| `web/work-design-system.html` | 设计系统案例：Token、组件、排版示意 |
| `web/admin.html` | 留言收件箱：密码门、列表、复制、删除，`noindex` |
| `web/styles.css` | 全站样式、Design Token、响应式、动效 |
| `web/assets/images/` | 所有截图和物料 |
| `functions/index.ts` | Deno 入口，读取 `ADMIN_PASSCODE`，绑定数据库 |
| `functions/routes.mjs` | 路由、校验、限流、鉴权、数据库读写 |
| `dev/preview-server.mjs` | 本地静态站 + 同源 Function 预览 |
| `dev/fake-db.mjs` | 内存数据库适配器 |
| `dev/messages-routes.test.mjs` | 留言路由检查 |
| `README.md` | 面向所有人的项目说明 |
| `HANDOFF.md` | 本文件，面向接手改版的人 |

---

## 5. 架构

```text
浏览器
  ├─ web/*.html + styles.css + assets/        静态页面
  └─ /functions/v1/app/api/*                  同源请求
            │
            ▼
functions/index.ts                            Deno 入口（平台注入 _qoder/backend.mjs）
  └─ functions/routes.mjs                     业务路由（依赖注入，可在 Node 复用）
            │
            ▼
app.contact_messages                          PostgreSQL 业务表
```

要点：

- 前端请求的是同源路径 `/functions/v1/app`，不需要单独配 CORS。
- `functions/index.ts` 里的 `./_qoder/backend.mjs` 由 Qoder Sites 在部署时注入；仓库里没有它，本地预览走 `dev/preview-server.mjs` 的适配层。
- 本地预览使用内存数据库，重启即清空；不会写云端。
- 线上函数与数据库由 Qoder Sites 托管，站点当前已有 `database`、`functions`、`storage` 能力；本站点只用到前两个。

---

## 6. 设计系统速查

### 颜色与尺寸

在 `web/styles.css` 顶部 `:root`：

| Token | 值 |
| --- | --- |
| `--bg` | `#07080d` |
| `--bg-elevated` | `#0e1018` |
| `--accent` | `#6c5ce7` |
| `--accent-light` | `#a29bfe` |
| `--text` | `#e8eaed` |
| `--text-secondary` | `#9aa0a8` |
| `--gradient-1` | 紫 → 青 |
| `--gradient-2` | 粉 → 紫 |
| `--radius` | `16px` |
| `--max-width` | `1200px` |

字体走系统栈：`Inter`、`-apple-system`、`Segoe UI` 等；等宽用 `JetBrains Mono` / `SF Mono`。

### 常用结构类

| 类名 | 用途 |
| --- | --- |
| `.container` | 最大宽度 1200、左右 24px 内边距 |
| `.glass` | 玻璃卡片：半透明背景 + 模糊 + 边框 |
| `.detail-section` | 详情页标准区块 |
| `.work-visual` | 案例封面容器，默认 `aspect-ratio: 4/3` + `object-fit: cover` |
| `.work-visual--contain` | 完整显示图片，不裁切 |
| `.phone-frame` | 手机截图外框，图片 `height: auto` |
| `.browser-frame` | 浏览器窗口外框 |
| `.frame-crop` | 长截图裁切预览，底部渐变淡出 |
| `.gallery-strip` | 横向滚动、滚动吸附 |
| `.entry-grid` | 二维码 / 海报两栏布局 |
| `.sticker-grid` | 4 套贴纸模板网格 |
| `.animate-in` | 滚动入场动画，JS 添加 `.visible` |

### 响应式断点

- `1024px`：收紧部分栅格和间距。
- `768px`：主布局改单列、联系方式单列、手机框缩小。
- `480px`：流程与能力网格进一步单列。

### 关键图片规则

```css
img { max-width: 100%; height: auto; }
```

这条规则不能删。没有它时，HTML 里的 `width` / `height` 属性会在 CSS 限宽后保留固定高度，把长截图、二维码、海报拉变形。需要裁切的容器用 `object-fit`，不要给 `img` 写死高度。

---

## 7. 本地运行与验证

要求 Node.js 20+，零第三方依赖。

```bash
# 完整预览：静态站 + 留言 API + 内存数据库
npm run dev
# http://127.0.0.1:4180

# 端口冲突时
PORT=4181 npm run dev

# 留言路由检查
npm test
```

本地管理密码默认 `local-pass-2026`，只用于本地：

```bash
ADMIN_PASSCODE=your-local-pass npm run dev
```

本地收件箱：<http://127.0.0.1:4180/admin.html>。

只预览静态页面：

```bash
cd web
python3 -m http.server 8080
```

此时表单没有后端，提交会提示联系微信，这是预期行为。

---

## 8. 留言后台

### API

公开前缀：`/functions/v1/app`

| 方法 | 路径 | 权限 |
| --- | --- | --- |
| `GET` | `/api/health` | 公开 |
| `POST` | `/api/messages` | 公开 |
| `GET` | `/api/messages?limit=100` | `x-admin-passcode` |
| `DELETE` | `/api/messages/:id` | `x-admin-passcode` |

提交字段：

```json
{
  "name": "张三",
  "contact": "wx: zhangsan",
  "project_type": "小程序",
  "message": "想做一个点单小程序，大概多久？",
  "website": ""
}
```

限制：

- `name` ≤ 60、`contact` ≤ 120、`project_type` ≤ 40、`message` ≤ 2000。
- 请求体 ≤ 16 KiB，必须是 `application/json`。
- 提交限流：每 IP 10 分钟 5 次；每实例 10 分钟 40 次。
- 密码错误限流：每 IP 10 分钟 12 次；每实例 10 分钟 40 次。
- 蜜罐字段 `website` 非空时静默丢弃并返回成功。

错误码：`invalid_input` 400、`unauthorized` 401、`not_found` 404、`method_not_allowed` 405、`payload_too_large` 413、`rate_limited` 429、`service_not_configured` 503、`database_unavailable` 503。

### 数据库

```sql
create table app.contact_messages (
  id uuid primary key,
  name text not null,
  contact text not null,
  project_type text not null,
  message text not null,
  created_at timestamptz not null
);

create index contact_messages_created_at_idx
  on app.contact_messages (created_at desc);
```

`id` 和 `created_at` 由函数插入时生成。

### 管理密码

- 位置：**Qoder 站点 → 设置 → 环境变量 → `ADMIN_PASSCODE`**。
- 当前状态：已配置并同步；未带密码访问 `/api/messages` 返回 `401`。
- 密码值不要写进代码、README、交接文档或聊天记录。
- 如果管理页提示“未配置”，先等环境变量同步；仍不行再发布一版声明了该变量的版本。

### 用 curl 测线上接口

Qoder 网关要求同源请求头，否则会返回 `sites_gateway_origin_forbidden`：

```bash
curl -i 'https://solo-fullstack-juwq2q96p45.qoder.zone/functions/v1/app/api/messages?limit=5' \
  -H 'origin: https://solo-fullstack-juwq2q96p45.qoder.zone'
```

不带密码应返回 `401`；这是正常鉴权，不是服务坏了。

---

## 9. 重新部署

### 前置检查

- [ ] `git pull` 拿到最新 `main`。
- [ ] `npm test` 通过。
- [ ] `npm run dev` 本地打开首页、案例页、联系页、收件箱。
- [ ] 390px 和 1280px 各看一遍，确认图片没有拉伸、横向没有溢出。
- [ ] 改过数据库结构才需要迁移；只改页面不需要。

### Qoder Sites 发布

1. 在 Qoder 中打开这个项目目录（同一个账号/工作区）。
2. 沿用现有的 Qoder Sites 项目，**不要新建站点**，避免地址和数据分裂。
3. 代码里如果仍然引用 `ADMIN_PASSCODE`，确认环境变量已存在并同步。
4. 在 Sites 里准备并发布新版本。
5. 发布完成后逐项验证：
   - `/`、`/work-shiguangji.html`、`/admin.html` 返回 200。
   - `/functions/v1/app/api/health` 返回 `{"ok":true}`。
   - 不带密码访问 `/api/messages` 返回 `401`。
   - 用真实密码登录 `/admin.html`，能读到留言。
   - 提交一条测试留言 → 在收件箱看到 → 删除，保持收件箱干净。

### 如果缪斯没有这个 Qoder 站点的权限

- 最稳的方式：缪斯在 GitHub fork / 新建分支改，提 PR 或把补丁交给站点所有者发布。
- 或者缪斯用自己的 Qoder 账号发布到自己的站点；这会得到一个新地址，不会影响当前线上站。
- 只把 `web/` 部署到 Vercel / Netlify / Cloudflare Pages / Nginx 也可以，但**表单和收件箱需要后端**；静态托管只能看页面，提交会失败。接法见 `README.md` 的「部署」章节。

---

## 10. 改版时必须注意的坑

1. **不要删全局 `img { height: auto; }`**。删了以后，长截图、二维码、海报会再次被 HTML 高度属性拉变形。
2. **长截图不要给 `img` 设固定高度**。需要裁切时用 `.frame-crop` 包住，让图片自然高度被容器裁切。
3. **替换图片时同步改 `alt` 和 `width` / `height`**，数值要和新图真实尺寸一致，避免布局跳动。
4. **不要创建或提交 `functions/_qoder/`**。它由 Qoder 在部署时注入；手写会冲突。
5. **不要手改 `.qoder.site`**。它由 Qoder 生成，包含云资源信息，也已在 `.gitignore` 中排除。
6. **不要把 `ADMIN_PASSCODE` 写进代码或文档**。只放站点设置；本地测试用 `local-pass-2026`。
7. **线上右下角有 Qoder 水印**，是平台注入的，不在源码里；本地预览没有。不要为了去水印改发布流程。
8. **管理接口 401 vs 503**：401 是密码没带/错误；503 是服务端没配置密码。两者的处理方式不同。
9. **限流是单实例内存态**，重启会重置，不是分布式保证；公开站点被针对时应加 Turnstile / hCaptcha 或网关限流。
10. **收件箱用 `sessionStorage` 保存密码**；清浏览器存储或换设备需要重新输入。
11. **页面里有真实联系方式和作品截图**。仓库是公开的；继续公开新素材前先检查隐私信息。
12. **联系页依赖同源函数**。换域名或换托管平台时，要同步改 `contact.html` / `admin.html` 里的 `/functions/v1/app` 前缀，或配置同源重写。

---

## 11. 交接检查清单

- [ ] 能 `git clone` 并 `npm run dev` 打开首页。
- [ ] `npm test` 全部通过。
- [ ] 知道 `web/` 是发布目录，`functions/` 是后端，`dev/` 只用于本地。
- [ ] 知道 `ADMIN_PASSCODE` 在站点设置里，且没有写进仓库。
- [ ] 知道线上管理接口未带密码返回 401 是正常的。
- [ ] 知道改完页面后如何发布、发布后验证哪些地址。
- [ ] 知道图片变形问题和全局 `height: auto` 规则。
- [ ] 知道 `.qoder.site` 和 `_qoder/` 不能提交。
- [ ] 知道如果只做静态托管，留言表单和收件箱不会工作。

---

## 12. 不要提交 / 不要外传

- `.qoder.site` 部署描述文件（含云资源信息）。
- `functions/_qoder/`（平台注入）。
- 真实 `ADMIN_PASSCODE` 值、任何 token、`.env`。
- `node_modules/`、`.DS_Store`。
- 未经确认的个人隐私截图或后台真实数据。

`.gitignore` 已覆盖上述大部分文件；提交前仍然建议 `git status` 看一眼。

---

## 13. 相关文档

- [README.md](README.md)：项目介绍、完整 API、数据库、部署和改造清单。
- [LICENSE](LICENSE)：MIT。
- 线上站点：<https://solo-fullstack-juwq2q96p45.qoder.zone>
- 源码仓库：<https://github.com/jpruby0127/solo-dev-portfolio>

---

交接完成后，如果缪斯只改视觉，建议从 `web/styles.css` 和 `web/index.html` 开始；如果改留言流程，先读 `functions/routes.mjs` 和 `dev/messages-routes.test.mjs`，改完补一条测试再发布。
