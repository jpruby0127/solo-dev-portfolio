# Solo Dev — 一个人的全栈作品站

一个可以直接改成自己作品集的个人站点模板：暗黑玻璃拟态、移动端优先、纯静态前端，外加一套**真的能收留言**的后端——留言写进数据库，你在手机上打开 `/admin.html` 输密码就能看。

不是只有一张好看的首屏：4 个主页面 + 3 个作品详情页 + 一个受密码保护的留言收件箱，全部可点、可跑、可改。

- **在线示例**：<https://solo-fullstack-juwq2q96p45.qoder.zone>
- **技术形态**：HTML / CSS / 原生 JavaScript + 服务端函数 + PostgreSQL
- **构建步骤**：没有。前端是静态文件，直接部署
- **许可证**：MIT，可自由修改和商用
- **交接文档**：[HANDOFF.md](HANDOFF.md)，给接手改版和重新部署的人

![站点首页](docs/preview.jpg)

---

## 预览

![食光记打卡多端界面](web/assets/images/multi-device.jpg)

| 暗黑主题 | 白天主题 |
| --- | --- |
| <img src="web/assets/images/ios-dark-home.jpg" alt="暗黑主题首页" width="260"> | <img src="web/assets/images/ios-light-home.jpg" alt="白天主题首页" width="260"> |

---

## 它包含什么

### 页面

| 路径 | 说明 |
| --- | --- |
| `web/index.html` | 首页：定位、数据栏、作品列表、能力矩阵、合作流程、常见问题、转化入口 |
| `web/about.html` | 关于页：个人介绍与技术栈 |
| `web/services.html` | 服务与报价：App / 小程序 / 网站三类套餐、对比表、合作流程 |
| `web/contact.html` | 联系页：真实留言表单，提交到后端并写入数据库 |
| `web/work-shiguangji.html` | 作品详情：食光记打卡，双主题截图、贴纸模板、Web 版、小程序码、宣传海报 |
| `web/work-admin.html` | 作品详情：运营管理后台，长截图预览与能力说明 |
| `web/work-design-system.html` | 作品详情：UI 设计系统，Token / 组件 / 排版示意 |
| `web/admin.html` | 留言收件箱：输入管理密码查看、复制联系方式、删除留言（`noindex`） |
| `web/styles.css` | 全站样式：Design Token、玻璃拟态、响应式、动效 |
| `web/assets/images/` | 示例截图与物料，替换成自己的即可 |

### 留言系统

- 访客提交表单 → 同源函数 `/functions/v1/app/api/messages` → `app.contact_messages` 表
- 管理端用密码读取留言，密码只保存在站点环境变量里，不写进前端代码
- 服务端做了输入清洗、长度限制、请求体上限、蜜罐字段、按 IP 和实例的尽力限流
- 前端提交成功后显示明确状态；失败时保留已填内容并提示错误，不会假装成功
- 收件箱使用 `textContent` 渲染访客内容，避免把留言当 HTML 执行

---

## 技术栈

- **前端**：原生 HTML / CSS / JavaScript，无框架、无打包器
- **视觉**：CSS 变量（Design Token）、玻璃拟态、渐变光斑、响应式布局、滚动入场动画
- **运行时**：Qoder Sites Edge Function（Deno），同源调用，无需单独配置 CORS
- **数据库**：Qoder Sites 托管 PostgreSQL，业务表位于 `app` schema
- **本地开发**：Node.js 20+，零第三方依赖；自带内存数据库预览服务和路由测试

---

## 架构

```text
浏览器
  ├─ web/*.html + styles.css + assets/       静态页面
  └─ /functions/v1/app/api/*                 同源请求
            │
            ▼
functions/index.ts                           Deno 入口，平台注入 _qoder/backend.mjs
  └─ functions/routes.mjs                    与框架无关的业务路由（依赖注入）
            │
            ▼
app.contact_messages                         PostgreSQL 业务表
```

本地的 `dev/preview-server.mjs` 用同一份 `routes.mjs` 搭配内存数据库，把「静态页面 + 真实路由」跑在 `127.0.0.1:4180`，不需要云端凭据。

> `functions/index.ts` 里的 `./_qoder/backend.mjs` 由 Qoder Sites 在部署时注入，**不要手写或提交这个目录**。仓库里没有它，本地预览走的是 `dev/preview-server.mjs` 的适配层。

---

## 本地运行

需要 Node.js 20 或更高版本。

```bash
git clone https://github.com/jpruby0127/solo-dev-portfolio.git
cd solo-dev-portfolio

# 启动完整本地预览（静态站 + 留言 API + 内存数据库）
npm run dev
# 打开 http://127.0.0.1:4180
```

本地管理密码默认是 `local-pass-2026`，只用于本地预览：

```bash
ADMIN_PASSCODE=your-local-pass npm run dev
```

打开 <http://127.0.0.1:4180/admin.html>，输入本地密码即可查看留言。内存数据在重启后清空，不会写任何云端资源。

运行留言路由检查：

```bash
npm test
```

检查覆盖健康检查、正常提交、必填校验、蜜罐静默丢弃、错误 Content-Type、超大请求体、无密码/错误密码、列表、删除、缺少服务端密码等路径。

只想预览静态页面也可以：

```bash
cd web
python3 -m http.server 8080
```

此时表单没有后端，会在提交时提示联系微信——这是预期行为。

---

## 留言 API

公开入口：`/functions/v1/app`，下表中的路径都相对于它。

| 方法 | 路径 | 权限 | 说明 |
| --- | --- | --- | --- |
| `GET` | `/api/health` | 公开 | 健康检查，返回 `{ "ok": true }` |
| `POST` | `/api/messages` | 公开 | 提交留言，返回 `{ "ok": true }`（201） |
| `GET` | `/api/messages?limit=100` | 管理密码 | 读取留言，按时间倒序，`limit` 范围 1–200 |
| `DELETE` | `/api/messages/:id` | 管理密码 | 删除一条留言，`id` 为 UUID |

管理请求需要请求头：

```http
x-admin-passcode: <你的管理密码>
```

### 提交字段

```json
{
  "name": "张三",
  "contact": "wx: zhangsan",
  "project_type": "小程序",
  "message": "想做一个点单小程序，大概多久？",
  "website": ""
}
```

| 字段 | 必填 | 规则 |
| --- | --- | --- |
| `name` | 是 | 字符串，清洗后 1–60 字 |
| `contact` | 是 | 字符串，清洗后 1–120 字 |
| `project_type` | 否 | 字符串，最多 40 字 |
| `message` | 是 | 字符串，清洗后 1–2000 字，保留换行 |
| `website` | 否 | 蜜罐字段，任何非空值都会被静默丢弃并返回成功 |

其他约束：

- 请求必须是 `Content-Type: application/json`
- 请求体最大 16 KiB
- 提交限流：每 IP 10 分钟 5 次；每实例 10 分钟 40 次
- 密码错误限流：每 IP 10 分钟 12 次；每实例 10 分钟 40 次
- 所有响应带 `cache-control: no-store`

### 错误码

| HTTP | `error` | 含义 |
| --- | --- | --- |
| 400 | `invalid_input` | 内容类型、JSON、字段或 `limit` 不合法 |
| 401 | `unauthorized` | 缺少或错误的 `x-admin-passcode` |
| 404 | `not_found` | 路径不存在 |
| 405 | `method_not_allowed` | 方法不支持 |
| 413 | `payload_too_large` | 请求体超过 16 KiB |
| 429 | `rate_limited` | 触发了提交或密码尝试限流 |
| 503 | `service_not_configured` | 服务端没有配置 `ADMIN_PASSCODE` |
| 503 | `database_unavailable` | 数据库查询失败 |

---

## 数据库

业务表只有一张。Qoder Sites 使用 `app` schema；迁移 SQL 如下：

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

`id` 和 `created_at` 由 Function 在插入时生成，所以表上不设默认值。

`functions/routes.mjs` 只使用一组很小的数据库接口：

```text
db.from(table).insert(row)
db.from(table).select(columns).order(column, { ascending }).limit(n)
db.from(table).delete().eq(column, value)
```

要换数据库或 ORM，按这组接口写一个适配器即可；`dev/fake-db.mjs` 是一个可运行的最小示例。

---

## 部署

### 方式一：Qoder Sites（当前示例使用的方式）

1. 在 Qoder 中打开这个项目目录。
2. 为站点启用 **数据库 + Functions**（数据库访问权限选 `read_write`），应用上面的建表 SQL。
3. 发布站点；`functions/index.ts` 会自动获得平台注入的 `_qoder/backend.mjs`。
4. 在 **站点 → 设置 → 环境变量** 中添加：
   - 名称：`ADMIN_PASSCODE`
   - 值：你自己的管理密码（建议 8 位以上，不要用示例密码）
5. 重新发布声明了该环境变量的版本，然后访问：
   - `/functions/v1/app/api/health` 应返回 `{"ok":true}`
   - `/admin.html` 输入密码应能读到留言

> 密码只填在站点设置里，不要写进代码、README 或聊天记录。没有配置 `ADMIN_PASSCODE` 时，公开表单仍可收留言，但管理接口会返回 `503 service_not_configured`，收件箱会保持锁定——这是有意的安全默认值。

### 方式二：任意静态托管 + 你自己的后端

`web/` 目录可以原样部署到 Vercel、Netlify、Cloudflare Pages 或 Nginx，发布目录指向 `web`。GitHub Pages 只支持仓库根目录或 `docs/` 作为站点目录，想直接托管需要加一个发布工作流，或者把 `web/` 的内容复制到 `docs/`。

但要注意：表单和收件箱依赖同源后端。如果只用静态托管：

- `contact.html` 提交会失败（表单仍是真实请求，不会假装成功）
- `admin.html` 无法读取留言

有两个改法：

1. 把 `functions/routes.mjs` 挂到你自己的 Node 服务或 Serverless Function 上（它不依赖 Deno，只依赖 Fetch API 风格的 `Request` / `Response`）。
2. 修改 `web/contact.html` 和 `web/admin.html` 里的 `/functions/v1/app` 前缀，指向你的 API 域名；或者在你的托管平台配置一条同源重写到函数。

`dev/preview-server.mjs` 就是一份完整的 Node 挂载示例。

---

## 改成你自己的站点

建议按这个顺序改，改完搜一遍旧信息：

- [ ] 全站搜索 `Solo Dev`，替换成你的品牌名（导航、页脚、标题）
- [ ] 全站搜索 `jpruby`，替换成你的微信 / 联系方式（联系页、页脚、表单提示）
- [ ] 替换 `web/assets/images/` 里的示例截图，同步更新 `alt` 和 `width` / `height`
- [ ] 改首页的定位文案、数据栏、作品列表和案例链接
- [ ] 改 `about.html` 的个人介绍、技术栈和经历
- [ ] 改 `services.html` 的服务内容和报价方式
- [ ] 改 `web/styles.css` 顶部 `:root` 里的颜色、圆角、字体和最大宽度
- [ ] 改每个页面的 `<title>`、`<meta name="description">` 和 `favicon`
- [ ] 删除不需要的作品详情页，并清理首页链接
- [ ] 配置 `ADMIN_PASSCODE`，确认 `/admin.html` 能登录
- [ ] 检查截图里是否有真实姓名、邮箱、手机号、后台数据等隐私信息

图片不会因为 CSS 限宽而被拉伸：`styles.css` 里有一条全局规则保留图片原始宽高比，`object-fit` 只用于需要裁切的容器。替换图片时保留准确的 `width` / `height` 属性，就能避免布局跳动。

---

## 安全与隐私

这不是一个「演示成功就算成功」的表单：

- 管理密码通过环境变量注入，服务端只做 SHA-256 摘要比较，并使用固定时间比较
- 密码错误和提交频率都有限流；限流是**单实例内存态**，重启会重置，不构成分布式保证
- 访客输入会清掉控制字符、压缩空白、限制长度；管理端用 `textContent` 渲染
- 所有 API 响应禁用缓存；管理接口不会在 GET 请求里写入数据
- 仓库不包含真实密码；`dev/` 里的密码只是本地测试值
- `.qoder.site` 部署描述文件已在 `.gitignore` 中排除，避免公开云资源 ID
- 示例截图来自真实项目，可能包含演示账号数据；公开或复用前请替换成你自己的素材

---

## 已知边界

- 留言只存储在数据库里，没有邮件或微信通知；需要主动打开收件箱查看
- 收件箱是单一共享密码，没有多用户账号体系
- 没有图形验证码，防刷依赖蜜罐字段 + 尽力限流；公开站点如果被针对，应加 Turnstile / hCaptcha 或网关限流
- `functions/index.ts` 与 `_qoder/backend.mjs` 是 Qoder Sites 的运行时约定，不能直接拿到别的平台运行
- 本仓库不包含「食光记打卡」App 的源码，只包含作品站本身；案例页里的产品截图和二维码是展示物料

---

## 目录结构

```text
.
├── web/                          # 静态站点（部署目录）
│   ├── index.html
│   ├── about.html
│   ├── services.html
│   ├── contact.html
│   ├── admin.html                # 密码保护的留言收件箱
│   ├── work-shiguangji.html
│   ├── work-admin.html
│   ├── work-design-system.html
│   ├── styles.css
│   └── assets/
│       ├── favicon.svg
│       └── images/
├── functions/
│   ├── index.ts                  # Deno 入口（Qoder Sites 注入 _qoder/backend.mjs）
│   └── routes.mjs                # 业务路由，可在 Node 中复用
├── dev/
│   ├── fake-db.mjs               # 内存数据库适配器
│   ├── preview-server.mjs        # 本地静态站 + API 预览
│   └── messages-routes.test.mjs  # 留言路由检查
├── docs/
│   └── preview.jpg               # README 首页预览图
├── package.json
├── LICENSE
├── HANDOFF.md
└── README.md
```

---

## License

[MIT](LICENSE) © 2026 jpruby

如果这个模板帮你省了几天时间，欢迎在仓库里点个 Star，或者把改好的版本发给我看看。
