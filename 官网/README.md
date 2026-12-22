# JobsOCR · 官网

![Jobs出品，必属精品](https://picsum.photos/1500/400)

<!-- jobs-toc:start -->
<!-- jobs-toc:source {"v":2,"token":"[toc]"} -->
<details>
<summary>📚 目录（点击展开 / 收起）</summary>

- [🔥 前言](#%E5%89%8D%E8%A8%80)

</details>
<!-- jobs-toc:end -->

---

## 🔥 <span id="前言">前言</span>

> 当前总行数：12（有效行，不计空行、以 # 开头的行和代码围栏行，代码正文计入）

直接打开[静态入口](./index.html)可查看样本、行框和八组接入示例。[Windows 命令行](../README.md#windows)单列 PowerShell 示例，使用从源码编译的程序和同架构 DLL。正式版用 [**Three.js**](https://threejs.org/) 的 CSS3DRenderer 在三维空间叠放原图、行框和结果。拖动或用方向键调整视角，按回车复位。源文件直接预览保留 CSS 视图，不依赖网络或 WebGL。

[工程评分](./index.html#engineering-score)按[已有验证范围](../README.md#verification)核对核心回归、离线稳定性、桌面接入、移动端和分发。五组各 20 分，每组四项，每项有通过记录得 5 分，待验得 0 分。顶栏始终置顶，组名滚到顶栏下沿后保持可见，随本组末尾移出。右下角箭头立即跳到页首或页尾。页首只显示向下，页尾只显示向上，页中双向可用，整页可见时隐藏两键。构建时检查四个顶栏链接与标题顺序，并按待验条目复算各组和总分。

在本目录使用 Node.js 24+ 构建，只将三维脚本和许可输出到项目根目录的 `Build/WebsiteAssets/`。本地始终使用[唯一首页](./index.html)。[Pages 导出器](../.github/Pages/Build.mjs)在发布时将脚本接入该首页，导出六个公开文件。无需上传源码、用户图片、环境配置、模型或原始报告。

```sh
npm ci
npm run build
```

[构建器](./build.mjs)按[锁定版本](./package-lock.json)打包 Three.js 0.180.0 和 MIT 许可，esbuild 0.25.12 仅用于构建。打包前逐项核对 [Jobs 自制测试图](../代码/项目代码/Core/tests/Fixtures/MixedScript/00-OriginalThreeLines.png)和[三行回放数据](./sample-lines.json)。本机若保留 `.项目相关报告/混排回归/After/00-OriginalThreeLines.json`，另核对原始识别结果的成功状态、文字、边界框及置信度。缺少报告时仍可构建。这是可交互的本地识别回放，网页不提供上传或浏览器推理。

[数据库与版本](./index.html#database) · [验证范围](../README.md#verification) · [工程说明](../README.md)

<a id="🔚" href="#前言" style="font-size:17px; color:green; font-weight:bold;">我是有底线的➤点我回到首页</a>
