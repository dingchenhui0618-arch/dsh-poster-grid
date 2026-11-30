# 安全模型 / Security model

This document explains what **dsh-poster-grid** trusts, what it sends where, and what it deliberately does not do. It was read from `src/host.js`, `src/layout.js` and `src/client.cjs`. **If this document and the code disagree, the code is right and this document is a bug.**

> 一句话：这是一个**本地拼版器**。图片像素只在浏览器 Canvas 里，host 只收到宽高与排版参数；它不写文件、不联网、不收集遥测。

## 信任边界

| 表面 | 谁在用 | 鉴权 |
| --- | --- | --- |
| `POST /dsh-poster-grid/plan`（`ctx.webServer.register`） | 插件自己的面板 / 本机浏览器 | **插件不鉴权**，只依赖 DSH web server 的访问控制 |
| 浏览器 Canvas / ZIP | 当前页面 | 同源页面；图片来自用户本地选择 |

插件**不开端口**。它只在 DSH 的 web server 上注册一个前缀路由，和宿主共用同一个监听地址。能访问 DSH web server 的本机页面，就能调用这个路由；这不是多用户隔离边界。

## 数据流

1. 用户在面板里选择 3–9 张图。
2. 浏览器用 `URL.createObjectURL()` 解码图片，读出 `naturalWidth` / `naturalHeight`。
3. 面板把 **id + 宽 + 高 + 排版选项** POST 给 host；**不发文件名、不发像素、不发 base64**。
4. host 返回 `cells`（设计坐标 + 归一化裁切矩形）、`numbers`、`outputs`。
5. 浏览器按计划在 Canvas 里绘制，`canvas.toBlob()` 出 PNG；多档导出时在浏览器内拼 store-only ZIP。
6. 没有第 7 步。插件不写磁盘、不发网络请求、不调用模型、不收集遥测。

图片文件名只存在于客户端状态与缩略图里，不会进入 plan 请求，也不会写进日志。

## 路由做什么

```text
GET  /dsh-poster-grid/state
POST /dsh-poster-grid/plan
```

- `GET /state`：返回预设和硬限制，只读。
- `POST /plan`：读 JSON，校验后调用 `buildPlan()`；不写文件、不改配置、不调外部服务。
- 请求体上限 **64 KiB**（`MAX_BODY_BYTES`），超过返回 `413`。
- 未知路径 `404`，非 GET/POST `405`，非法 JSON / 非法字段 `400`，内部错误 `500`。
- 响应带 `cache-control: no-store`。
- 路由 disposer 挂在 `ctx.effect` 上；插件卸载时撤销。`webServer.register` 抛异常时被捕获，面板降级，不会 abort 整个 client boot。

## 输入校验

`buildPlan()` 在 host 侧拒绝：

- 少于 3 张或多于 9 张；
- 非整数 `count`、与 `images` 长度不一致；
- 宽高非正数、非有限数、超过 100000；
- 重复的 image id；
- 非法 `layout` / `ratio` / `fit` / `numbering.style` / `numbering.position`；
- 非 `#RGB` / `#RRGGBB` 颜色；
- 未授权的导出宽度、重复宽度、空宽度列表；
- 边距 / 间距导致格子宽度小于 40 px。

非法输入不会进入 Canvas，也不会进入文件名。颜色只接受十六进制，避免把任意字符串塞进 Canvas 的 `fillStyle`。

## 浏览器侧限制

- 单张文件上限 **30 MB**；只接受浏览器能稳定解码的 PNG / JPG / WebP。
- 导出档位固定为 1080 / 1440 / 2048 px；长图在 2048 档可能很高，超过 20000 px 时面板会提示内存压力。
- ZIP 是 **store-only**（不压缩），因为 PNG 已经压缩过；代价是包略大，收益是不用引入 deflate 实现。
- 没有撤销/历史；清空缩略图会释放 object URL，但不会恢复已经下载的文件。

## 不做什么

- **不把图片或文件名上传到任何地方。**
- **不写 `$DSH_HOME`、不写项目文件、不写临时图。**
- **不读 `~/.dsh` 下的配置或凭据。**
- **不调用 LLM、不调用第三方 API、不发遥测。**
- **不是权限边界**：同进程的其他插件本来就能绕过这个路由；它只降低误操作和误上传的概率。

## 依赖

运行时依赖为 **0**。host 只 import `node:fs` / `node:path` 风格的内置模块和自身 `layout.js`；client 由 `scripts/build.mjs` 内联 CSS 与 ZIP 写入器，不 require 任何第三方包。`scripts/shoot.py` 使用 Python Playwright + Pillow 做截图验证，属于开发工具，不随插件发布。

## 报告漏洞

请用 GitHub 的私密渠道：

<https://github.com/dingchenhui0618-arch/dsh-poster-grid/security/advisories/new>

个人项目，**不承诺响应时限**；会读、会修，修完写进 `CHANGELOG.md` 并说明影响范围。请不要把仍在生效的问题先发到公开 issue。
