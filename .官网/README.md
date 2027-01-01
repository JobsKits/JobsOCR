# JobsOCR · 官网

![Jobs出品，必属精品](https://picsum.photos/1500/400)

<!-- jobs-toc:start -->
<!-- jobs-toc:source {"v":2,"token":"[toc]"} -->
<details>
<summary>📚 目录（点击展开 / 收起）</summary>

- [🔥 前言](#%E5%89%8D%E8%A8%80)
- [一、操作与结果](#interactive)
- [二、构建与验收](#verification)

</details>
<!-- jobs-toc:end -->

---

## 🔥 <span id="前言">前言</span>

> 当前总行数：18（有效行，不计空行、以 # 开头的行和代码围栏行，代码正文计入）

从[三维演示](./index.html#demo)点击「回放识别过程」，依次查看原图、识别行框和可复制的文字。使用 [**Three.js**](https://threejs.org/) 的 CSS3DRenderer 叠放三层真实样本。无需注册、安装客户端或上传文件。浏览器只回放原生核心的结果，不执行模型推理。在 iOS 端处理选中照片时，可参考[原生选图回调](../.接入示例/README.md#ios)。

## 一、<span id="interactive">操作与结果</span> <a href="#前言">🔼</a> <a href="#🔚">🔽</a>

- 默认显示行框层的第一行。点选图层上的文字即可查看原文、整图像素坐标及单行置信度。三个图层只展示原图左半幅的文字区域。[整幅样图](./index.html#example)与首屏双向同步，保留原始回执第二行多出的一个空格。可复制单行、全文、[**Markdown**](https://markdown.cn) 或 JSON 节选。
- 拖动或用方向键旋转，聚焦视角区按回车复位。点击任一层或任一行即可停下回放。离开视口及切入后台时停止播放。开启减少动态效果时改为手动逐层查看，刷新恢复默认行、视角及格式。顶栏[语言和主题菜单](./preferences.js)默认跟随系统，可手动选择简中、繁中、藏、英、日、法、西、德、俄、韩和明暗模式。手动偏好保存在本机。切换时保留当前图层、选中行与输出格式，原始识别记录、代码及工程说明保留原文。
- [接入示例](./index.html#guide)提供八种选择。Python 的适用版本为 `[3.10, +∞)`，构建核心需要的 Rust 版本为 `[1.92, +∞)`。[Windows 命令行](../README.md#windows)单列 PowerShell 示例，使用从源码编译的程序和同架构 DLL。
- 选择 Apple 可查看 [**Bazel**](https://bazel.build/) 的 [iOS 构建入口](../README.md#bazel-ios)。产物已含 ONNX Runtime，图片桥和模型由宿主配置。页面回放与本地 SDK 构建分别验收。

[工程评分](./index.html#engineering-score)按[已有验证范围](../README.md#verification)核对核心回归、离线稳定性、桌面接入、移动端和分发。五组各 20 分，每组四项，每项有通过记录得 5 分，待验得 0 分。顶栏始终置顶，组名滚到顶栏下沿后保持可见，随本组末尾移出。右下角箭头立即跳到页首或页尾。页首只显示向下，页尾只显示向上，页中双向可用，整页可见时隐藏两键。构建时检查四个顶栏链接与标题顺序，并按待验条目复算各组和总分。

## 二、<span id="verification">构建与验收</span> <a href="#前言">🔼</a> <a href="#🔚">🔽</a>

在本目录使用 Node.js `[24, +∞)` 构建，只将三维脚本和许可输出到项目根目录的 `Build/WebsiteAssets/`。本机构建后双击[唯一首页](./index.html)即可使用三维视图。没有构建产物或浏览器不支持 CSS 透视时沿用可操作的 CSS 视图。[Pages 导出器](../.github/Pages/Build.mjs)在发布时将脚本接入该首页，导出六个公开文件。无需上传源码、用户图片、环境配置、模型或原始报告。

```sh
npm ci --ignore-scripts
npm run build
npm test
```

[构建器](./build.mjs)按[锁定版本](./package-lock.json)打包 Three.js 0.180.0 和 MIT 许可，esbuild 0.25.12 仅用于构建。打包前逐项核对 [Jobs 自制测试图](../项目代码/Core/tests/Fixtures/MixedScript/00-OriginalThreeLines.png)和[三行回放数据](./sample-lines.json)。本机若保留 `.项目相关报告/混排回归/After/00-OriginalThreeLines.json`，另核对原始识别结果的成功状态、文字、边界框及置信度。缺少报告时仍可构建。这是可交互的本地识别回放，网页不提供上传或浏览器推理。

构建同时核对 Rust 核心版本和输出字段、命令行用法、各端接入符号、网页样图尺寸和裁切范围。[浏览器回归](../.测试/.官网/demo.mjs)通过 playwright-core 1.56.1 启动已安装的 Chrome，检查文件直开和模拟 Pages 子路径。测试会重新构建，结束后移除自建临时导出目录，不操作真实剪贴板。缺少 Chrome 时可单独构建，浏览器交互需另验。

[数据库与版本](./index.html#database) · [验证范围](../README.md#verification) · [工程说明](../README.md) · [官网同步规约](../AGENTS.md#demo-sync)

<a id="🔚" href="#前言" style="font-size:17px; color:green; font-weight:bold;">我是有底线的➤点我回到首页</a>
