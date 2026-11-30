# dsh-poster-grid

[![CI](https://github.com/dingchenhui0618-arch/dsh-poster-grid/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/dingchenhui0618-arch/dsh-poster-grid/actions/workflows/ci.yml)
[![license](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![DSH](https://img.shields.io/badge/DSH-0.2.1--0.3.0-4D6BFE.svg)](https://github.com/deepseek-ai)

给 DeepSeek Harness 的**多图拼版器**：把 3–9 张成品图排成九宫格或单列长图，统一外边距、格间距与序号基线，一次导出 1080 / 1440 / 2048 三档 PNG，也可以直接打成一个 ZIP。

![拼版台：6 张图的 3 列拼版，右侧是真实 Canvas 预览与三档导出](docs/screenshot-1.png)

> 上面的截图由仓库里的真实 `lib/client.js` 和真实 host 路由渲染，不是静态 mock。生成脚本见 [`scripts/shoot.py`](scripts/shoot.py)。

## 为什么要有它

单张封面、卡片、竖版安全区这些工具解决的是「一张图怎么排」。发一组图时，麻烦的是另一半问题：**一组图怎么排成一条可发布的序列**。

九张图各自导出，再手工对齐边距、格间距和序号，很容易出现：

- 每张外边距差几个像素，发出去像没对齐；
- 5 张、7 张、8 张时最后一行的位置每次都要猜；
- 序号字号、位置、起始值每张不一致；
- 同一个版式要 1080 / 1440 / 2048 各来一遍，重复劳动；
- 为了不让人看见本地路径，还得先把图传到某个在线拼图站。

`dsh-poster-grid` 把这几件事收进一个面板：所有格子共用一套栅格参数，序号由同一个计划生成，导出在浏览器里完成，图片像素不离开本机。

## 它做什么

- **两种版式**：九宫格栅格、单列长图。
- **按张数自适应**：3 张是 3×1，4 张是 2×2，5–6 张是 3×2，7–9 张是 3×3；不完整的末行居中，不会留出一个尴尬的空格。
- **统一边距与基线**：外边距、格间距、格子比例是全局参数；同一行的格子共享上下基线，同一列的格子共享左右基线。
- **两种序号样式**：圆形徽标、角落大数字；支持左上 / 右上 / 左下 / 右下、起始值、位数、强调色。
- **两种填充**：`cover` 裁边填满，`contain` 完整留白；裁切矩形由 host 算好，浏览器只负责画。
- **多档导出**：1080 / 1440 / 2048 三档任意勾选；单档 PNG 或一次打包 ZIP。ZIP 是浏览器内生成的 store-only 包，不上传。
- **本地合成**：host 只收到图片宽高、顺序和排版参数；文件名、像素都不出浏览器。

![9 张图的 3×3 拼版与角落数字样式](docs/screenshot-2.png)

## 安装

从 GitHub 装到自己的 profile：

```sh
dsh plugin --profile <你的 profile> add github:dingchenhui0618-arch/dsh-poster-grid
```

装好后重启 DSH，对话视图里出现「拼版」Tab。也可以把仓库路径直接给 `dsh plugin add` 做本地安装。

## 版式规则

| 张数 | 九宫格形状 | 末行 |
| --- | --- | --- |
| 3 | 3 列 × 1 行 | 满行 |
| 4 | 2 列 × 2 行 | 满行 |
| 5 | 3 列 × 2 行 | 2 张居中 |
| 6 | 3 列 × 2 行 | 满行 |
| 7 | 3 列 × 3 行 | 1 张居中 |
| 8 | 3 列 × 3 行 | 2 张居中 |
| 9 | 3 列 × 3 行 | 满行 |

长图模式固定为单列，从上到下；每个格子与栅格模式共用同一套比例、边距和序号规则。

格比支持 `1:1`、`4:5`、`3:4`、`16:9`。所有格子强制同比例，这是「基线统一」的前提；如果允许每张图自由比例，行高就会参差，序号也无法落在同一条基线上。

## 边距、基线与序号

- **外边距**：画布四边到第一列/最后一列、第一行/最后一行格子的距离。
- **格间距**：相邻格子之间的距离；行与列使用同一个值。
- **基线**：同一行的格子顶边和底边严格对齐，同一列的格子左边和右边严格对齐；序号在每格内使用固定内距，因此同一行序号的基线一致。
- **序号内距**：按格子短边的 8% 计算（12–40 px @1080），徽标直径按短边 16% 计算（36–96 px）。这些数字是计划的一部分，可在 [`src/layout.js`](src/layout.js) 里读。
- **徽标**：实心圆 + 深色数字，圆心落在固定内距的角上。
- **角落数字**：大号数字压角，`top` 位置使用字体基线，`bottom` 位置使用格子底边减内距；同一行不会一个高一个低。

## 导出

默认勾选 1080 / 1440 / 2048 三档。每一档的输出高度由画布比例计算，例如 6 张 4:5 三列是：

| 宽度 | 高度 | 文件名 |
| --- | --- | --- |
| 1080 | 905 | `poster-grid-grid-4x5-06-1080x905.png` |
| 1440 | 1207 | `poster-grid-grid-4x5-06-1440x1207.png` |
| 2048 | 1717 | `poster-grid-grid-4x5-06-2048x1717.png` |

「全部导出 ZIP」会按顺序渲染每一档、把它们装进一个 store-only ZIP。ZIP 条目本身就是最终 PNG，解压即用，不再二次编码。

长图在 2048 px 档可能很高（例如 9 张 4:5 约 2499 px 高），面板会提前显示高度；超过 20000 px 时给出内存提示。实际输出上限受浏览器 Canvas 限制，不建议在低内存设备上一次导出多张超长图。

## HTTP 接口

host 半区注册一个前缀 `/dsh-poster-grid`：

```text
GET  /dsh-poster-grid/state   # 预设、比例、硬限制
POST /dsh-poster-grid/plan    # 生成拼版计划
```

计划请求只包含宽高与选项，不包含图片内容：

```json
{
  "count": 6,
  "images": [
    { "id": "img-1", "width": 1200, "height": 1500 },
    { "id": "img-2", "width": 1500, "height": 1000 }
  ],
  "options": {
    "layout": "grid",
    "ratio": "4:5",
    "margin": 48,
    "gap": 16,
    "fit": "cover",
    "background": "#0A0A0B",
    "widths": [1080, 1440, 2048],
    "numbering": {
      "enabled": true,
      "style": "badge",
      "position": "top-left",
      "start": 1,
      "pad": 2,
      "accent": "#D8FF4A",
      "ink": "#0A0A0B"
    }
  }
}
```

响应里的 `plan.cells` 使用 1080 px 设计坐标，`plan.cells[].source` 与 `plan.cells[].dest` 是 0–1 归一化矩形；`plan.outputs` 是每档的宽高与文件名。客户端按 `output.width / 1080` 统一缩放，所以三档之间不会出现取整漂移。

`GET /state` 返回 `exportWidths`、`ratios`、`numberStyles`、`numberPositions`、`limits` 等，面板用它在第一帧就把控件画对。

## 开发

```sh
node scripts/build.mjs              # 零依赖构建，产出 lib/
node --test test/*.test.mjs         # 单元测试
node scripts/preview.mjs 4173       # 本地预览（真实 client bundle + 真实 host 路由）
python scripts/shoot.py 4174        # 真实浏览器截图 + 真实 ZIP 导出校验
```

`lib/` 是构建产物且入仓；改完 `src/` 必须重新 build。CI 会检查 `lib/` 与 `src/` 是否一致，不一致直接失败。

测试分四组：

- `test/layout.test.mjs`：栅格形状、边距、间距、裁切、序号基线、导出命名、输入校验。
- `test/host.test.mjs`：用 stub ctx 驱动真实 `apply()`，覆盖 state / plan / 400 / 413 / 405 / 卸载 / `webServer` 契约变化。
- `test/zip.test.mjs`：CRC32、store-only 头、文件名、UTF-8 标志、空文件、确定性。
- `test/manifest.test.mjs`：包声明、patch、构建产物、bundle 包装、CI 顺序、截图索引。

`scripts/preview.mjs` 只是验证工具，不进运行时。它用一个小型 React 替身挂载真实组件树，所以截图里的组件和样式与 DSH 面板一致；真正的 DSH 里由宿主 React 渲染。

截图需要 Python Playwright + Pillow。`scripts/shoot.py` 会在临时目录生成自己的示例图，截两张图到 `docs/`，并真实点击「全部导出 ZIP」，用 `zipfile` 校验条目数量、文件名和像素尺寸。

## 设计取舍

- **间距只走 4/8/12/16/24/32**，先定 `--pg-space-*` 再写布局；不出现 13 / 26 / 29 这类随手数字。
- **不放大面积渐变**：面板背景跟随宿主主题，彩色只出现在强调按钮、序号色和预览画布里的作品本身。
- **不用 emoji 当图标**：统一内联 SVG，同一套 1.7 px 描边。
- **字体显式指定**：`Geist` / `Inter` / `Noto Sans SC` / `PingFang SC` / `Microsoft YaHei`，数字用等宽栈。
- **颜色先定设计变量再动手**：宿主表面用 `color-mix(currentColor …)`，海报强调色是工具输出的内容色，不跟主题漂移。

## 边界（有意不做）

- **不把图片上传到任何地方**：没有云端拼图、账号、历史记录、分享链接。
- **不做逐图裁切手柄**：`cover` / `contain` 是全局策略；要单独挪构图，先在原图里裁好再放进来。
- **不做任意自定义导出尺寸**：只提供 1080 / 1440 / 2048 三档，保证每档的输出高度和文件名可预期。
- **不做拖拽排序**：缩略图上有左右移动按钮；力量放在「顺序 → 序号 → 一次导出」这条路径上，而不是再实现一套拖拽交互。
- **ZIP 不压缩**：PNG 已经压缩过，store-only 省掉一个 deflate 实现和一次 CPU 开销；代价是 ZIP 体积略大。
- **不处理 HEIC / AVIF / TIFF**：浏览器原生能稳定解码的 PNG / JPG / WebP 是输入边界。
- **不是安全边界**：host 路由依赖 DSH web server 的访问控制；它不校验来源，也不做多用户隔离。

图片只在浏览器内处理，host 只接收宽高和排版参数。完整的信任边界与已知限制见 [SECURITY.md](SECURITY.md)。

## 参考与差异

- **工程骨架**参考同作者的 [`dsh-warden`](https://github.com/dingchenhui0618-arch/dsh-warden)：零依赖 `scripts/build.mjs`、`cordis.patch.yml`、host/client 两个半区、`node --test` 测试布局。没有 fork，也没有复制它的业务代码；它解决的是工具调用审查，本插件只做图像排版。
- **ZIP 格式**按 PKZIP APPNOTE 的 store-only 子集实现；**Canvas 2D** 是浏览器标准能力，没有引入图像库。
- **方向来源**：这条方向来自 `dsh-plugin-daily` 日报，日报原文把证据标为「无直接证据」。因此本 README **不声称**生态里没有同类工具，只说明这个实现交付了什么；是否填补空白留给实际使用和后续调研判断。
- **和最初设想的差异**：
  - 设想写的是「九宫格或长图」；实现按张数自适应形状，5 / 7 / 8 张的末行居中，而不是一律 3×3。
  - 设想写的是「统一边距与基线」；实现把边距、间距、格比做成全局参数，序号用固定内距和统一基线，而不是逐张手调。
  - 设想写的是「自动加序号」；实现两种样式、四个角、起始值、位数和强调色。
  - 设想写的是「一次导出多档 PNG」；实现三档勾选、单档 PNG 和浏览器内 ZIP 打包。
  - 没有做：任意尺寸、逐图裁切、拖拽排序、云端和历史记录。

## License

MIT
