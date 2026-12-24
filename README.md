# GitHub 控制台 · DeepSeek Harness 插件

在 DeepSeek Harness 的左侧打开一扇安静的 GitHub 窗口：先看自己的仓库与开放 Issue，再去发现热门项目、搜索仓库、阅读 README、查看 Pull request。只读浏览，不修改仓库，也不需要切换浏览器标签页。

![在真实 DeepSeek Harness 中打开的 GitHub 控制台「我的仓库」](docs/screenshots/mine.png)

> 截图来自本插件在 DeepSeek Harness `0.3.0-rc.5` 中的真实运行效果，数据来自 GitHub 公共 API。

## 功能

- **我的仓库（默认首页）**：复用当前 DSH 已登录的 GitHub 身份，按最近推送顺序展示自己的仓库（包括私有仓库）、可见性、主要语言、Star / Fork 数，以及每个仓库的开放 Issue 状态。有开放 Issue 的仓库会突出显示数量并预览最近两条标题，可直接点进仓库的 Issues 列表；如果某个仓库的 Issue 查询失败，只在该卡片标注「暂时无法确认」，不影响整个列表。未连接 GitHub 时不会退回公共结果充当「自己的仓库」，而是提示先连接账号，并保留下方「去开源发现看看」的入口。
- **发现**：热门仓库与最近六周的新兴项目；AI 智能体、Rust 工具、前端框架、Python、开发工具等快捷方向。
- **搜索**：支持 `owner/repo`、普通关键词、`topic:` 等 GitHub 仓库搜索语法；按最佳匹配、Star、Fork 或最近更新排序，分页浏览。
- **仓库详情**：Star、Fork、Watch、开放 Issue 数、语言、许可证、默认分支、主题、创建与更新时间、仓库体积及主页链接。
- **README 阅读**：在 DSH 内渲染标题、列表、引用、表格、代码块、链接与强调等 Markdown；展示前 16,000 个字符，远程图片不加载、危险链接不会变成可点击链接。
- **Issues / Pull requests**：切换开放/关闭状态、分页、查看作者、标签、评论数、更新时间等摘要，并在 GitHub 上打开原文。
- **连接状态**：若当前 DSH 已配置 GitHub 凭据，自动复用并显示「已连接 @用户名」；否则回退为匿名公共访问，仍然可以浏览。
- **中英双语与主题适配**：中文 / English，配色从 DeepSeek Harness 主题变量派生，支持浅色、深色和窄屏布局。
- **只读代理**：浏览器端不接触 GitHub 凭据。令牌只在 DSH 宿主进程中使用，七条只读接口返回整理后的安全数据。

| 真实 DSH 侧栏入口 | 仓库详情与 README |
| --- | --- |
| ![侧栏入口](docs/screenshots/sidebar-entry.png) | ![仓库详情](docs/screenshots/repository.png) |

| 仓库搜索 | Issues |
| --- | --- |
| ![搜索](docs/screenshots/search.png) | ![Issues](docs/screenshots/issues.png) |

## 安装

要求：DeepSeek Harness `>= 0.3.0-rc.5 < 0.4.0`，桌面版或 `web` 模式。插件自带编译后的客户端代码，安装无需构建。

### 从发行包安装

1. 打开本仓库的 **Releases**，下载 `dsh-github-console-left-0.2.0.tgz`（或直接下载源码目录）。`v0.1.0` 仍保留为旧版存档。
2. 在终端把它安装到 DSH 配置档（桌面版默认配置档是 `desktop`）：

   ```powershell
   dsh plugin --profile desktop add file:D:/下载/dsh-github-console-left-0.2.0.tgz
   ```

   如果已经把目录克隆到本机，也可以把 `file:` 后面换成该目录的绝对路径。
3. 重启 DeepSeek Harness。左侧导航中会出现「GitHub 控制台」；点击后插件会占用主区域，与已有的右侧 GitHub 面板互不影响。

也可以在 DSH 的插件管理界面中安装本地目录或 `.tgz` 包，再重启应用。

> 如果 `dsh` 不在 `PATH` 中，请使用 DSH 安装目录里的 CLI 可执行文件；不同版本的 DSH 安装路径可能略有不同。

### 从源码安装

```powershell
git clone https://github.com/Zirsn/dsh-github-console-left.git
cd dsh-github-console-left
npm ci
npm test
$pluginPath = (Get-Location).Path.Replace('\', '/')
dsh plugin --profile desktop add "file:$pluginPath"
```

修改 `client/client.js` 后需要重新安装（或把改动同步到配置档 `node_modules/dsh-github-console-left` 中）并重启 DSH。DSH 插件管理器安装的是源码副本，而不是指向工作目录的符号链接。

## 使用

1. 点击左侧 **GitHub 控制台**。
2. 打开后先看到 **「我的仓库」**：已连接时会列出自己的仓库，并逐张卡片说明是否有开放 Issue；点击「去开源发现看看」则进入公共的「发现」页，同时加载热门与新兴仓库，也可以直接点击推荐方向。
3. 在顶部搜索框输入仓库名、关键词或 `topic:ai` 等条件并回车。例如搜索 `Zirsn/qimu-workbench`。
4. 点击仓库标题（「我的仓库」卡片底部的「查看」也可）阅读 README 与仓库信息；在详情页切换到 **Issues** 或 **Pull requests**，按开放/已关闭筛选。在「我的仓库」卡片上，有开放 Issue 时可直接点「查看」进入该仓库的 Issues。
5. 顶部刷新按钮会绕过宿主内存缓存重新请求 GitHub；右上角状态胶囊显示当前连接身份。点击 GitHub 图标或 README 右上角的「在 GitHub 阅读全文」会在新标签页打开原页面。

## 授权与隐私

- 插件不修改 GitHub 中的任何内容，也不创建 Issue、Star 或评论。
- **请勿把 GitHub Personal Access Token 填进插件或页面**。本插件不提供令牌输入框；它只读取 DSH 自己的 GitHub 工具凭据记录 `dsh-github/token`（且仅接受 `kind: 'api-key'`）。
- 令牌保存在主进程内，通过 `lib/github.js` 添加 `Authorization` 请求头发送；不会进入响应、错误文本或缓存。HTTP 错误信息只保留状态码与限流元数据。
- 没有凭据、凭据不可读或令牌返回 401 时，自动使用 GitHub 公开匿名接口。匿名配额较低，达到限制时界面会给出重试提示及限流信息。
- 插件只请求 `https://api.github.com`，不加载 README 中的远程图片、不执行仓库内容、不渲染原始 HTML。仓库内容仅作为文本数据展示。
- 宿主缓存仅保存在内存中，重启 DSH 即清空：仓库数据与个人仓库列表 30 秒、搜索与单仓库 Issue 汇总 45 秒、发现页 180 秒、状态 300 秒、README 120 秒；最多保留 120 项。「我的仓库」最多列出最近推送的 100 个仓库，并用「100+」标注已触及上限。

## 配置

在插件的 `cordis.patch.yml` 配置项中可调整请求超时（毫秒），默认 15 秒：

```yaml
- insert:
    - id: github-console-left
      name: "dsh-github-console-left"
      config:
        timeoutMs: 15000
```

## 工作原理

```text
DeepSeek Harness
├─ 宿主进程  lib/index.js + lib/github.js
│   ├─ 注册 7 条精确 GET 路由 /github-console-left/api/*
│   ├─ 校验 DSH 会话 + x-ghl-client 请求头
│   ├─ 从 DSH credentials 读取 GitHub 令牌（可选）
│   └─ 请求 api.github.com → 校验与整形 → 内存缓存 → JSON
└─ 客户端    client/client.js
    ├─ sidebar.panellist: id github-console-left, order 31
    ├─ main: key github-console-left
    └─ 原生 React.createElement + 作用域 CSS 渲染全部界面
```

### 宿主接口

路由均需登录态（`auth: 'required'`），客户端额外发送 `x-ghl-client: 1`；仅允许 `GET`。响应为 `{ ok: true, ...data }` 或 `{ ok: false, error: { code, message, ... } }`。

| 路径（前缀 `/github-console-left/api`） | 查询参数 | 内容 |
| --- | --- | --- |
| `/status` | — | 验证身份、登录名、限流信息 |
| `/mine` | `fresh=1` | 当前登录用户自己的仓库、可见性与逐仓库开放 Issue 汇总 |
| `/discover` | `fresh=1` | 热门仓库 + 新兴仓库 |
| `/search` | `q`, `page`, `sort`, `fresh` | 仓库搜索 |
| `/repo` | `repo=owner/name`, `fresh` | 仓库详情 |
| `/readme` | `repo=owner/name`, `fresh` | README 文本（最多 16,000 字符） |
| `/issues` | `repo`, `kind=issues\|pulls`, `state=open\|closed`, `page`, `fresh` | Issue / PR 列表 |

`lib/github.js` 不依赖 DSH，便于独立测试；仓库名按 `owner/repo` 严格校验，上游超时 15 秒，异常映射为明确错误码（`RATE_LIMITED`、`NOT_FOUND`、`TIMEOUT`、`NETWORK_ERROR` 等）。界面链接只接受 `https:` 地址，并以 `noopener noreferrer` 在新标签页打开。

## 项目结构

```text
dsh-github-console-left/
├─ lib/
│  ├─ index.js                 宿主入口：路由、令牌读取、错误封包
│  └─ github.js                只读 GitHub 客户端、缓存、校验与整形
├─ client/
│  └─ client.js                DSH 客户端模块（自带编译后的 React 元素与作用域 CSS）
├─ locale/{zh,en}.json         插件名本地化
├─ tests/                      node:test 测试（GitHub 客户端、路由、客户端渲染）
├─ docs/screenshots/           真实 DSH 运行截图
├─ cordis.patch.yml            DSH 插件注册补丁
├─ package.json                插件清单、出口与版本约束
├─ LICENSE / COPYING           LGPL-3.0 与所引用的 GPL-3.0 许可全文
└─ icon.svg                    侧栏与插件管理图标
```

客户端代码是一个由 `__ModuleLoader__.load({ id, factory })` 注册的已编译模块，factory 仅使用 DSH 传入的 `React` 与注入的 `ctx.locale` / `ctx.slots`，不依赖打包器即可直接加载；界面样式全部收在 `.ghl-root` 作用域内。

## 开发与测试

```powershell
npm ci
npm test               # 全部测试：GitHub 客户端 / 路由 / 客户端渲染
npm run test:client    # 仅渲染层
```

当前测试共 34 项，使用 Node 内置测试运行器、注入式假 GitHub 上游和 `react-dom/server` 渲染检查，覆盖：

- 令牌读取、认证/匿名回退、401 重试、限流与超时。
- 仓库名校验、发现/搜索/详情/README/Issue 与 PR 的数据整形和缓存；「我的仓库」的登录要求、最近推送排序、100 仓库上限、开放 Issue 计数（使用 Search API，不把 PR 计成 Issue）、单仓库查询失败隔离、标题预览、unknown 计数与失败结果不缓存。
- 七条路由的路径、鉴权头校验、方法限制、错误映射与令牌不泄漏。
- 侧栏入口注册、中英双语、发现/搜索/仓库/Issue/README/我的仓库渲染（含开放 Issue 警告、未知状态、未登录提示）、Markdown 安全边界和交互事件。

### 已验证环境

- Windows 11 x64，DeepSeek Harness `0.3.0-rc.5`。
- 在隔离的 DSH `web` 配置档与真实桌面配置档中通过真实 GitHub API 验证：侧栏入口出现，默认「我的仓库」以已连接 `@Zirsn` 显示两个公开仓库（实时汇总均为 0 个开放 Issue）；从仓库卡片进入详情并渲染 README；去发现页、搜索 `Zirsn/qimu-workbench`、切换 Issues / Pull requests 均正常；浏览器控制台无报错。非零开放 Issue、部分 Issue 查询失败和无登录提示由注入式测试覆盖。
- 宿主端在无 DSH 第三方依赖的情况下运行；开发依赖仅用于测试（React / React DOM）。

## 许可

[GNU Lesser General Public License v3.0 only](LICENSE)（`LGPL-3.0-only`）© 2026 Zirsn。LGPL v3 引用的 [GNU GPL v3 全文](COPYING) 随项目一并提供；SPDX 标识见 `package.json`。

LGPL v3 是宽松的自由/开源许可证：**它允许商业使用**，但分发修改版或链接了本库的作品时需遵守其源码提供与许可声明条件。如果你希望「禁止商业使用」，LGPL v3 并不提供这种限制，需要改用相应的非商业许可证（本项目未采用）。旧版本（`v0.1.0`）及其发行物按当时的 MIT 许可证分发，已授予的许可不会因后续版本改证而撤回。

本项目是非官方的社区插件，与 GitHub, Inc. 无关联。GitHub 是其权利人的商标。
