# MacOS 图片识别源码示例

![Jobs出品，必属精品](https://picsum.photos/1500/400)

<!-- jobs-toc:start -->
<!-- jobs-toc:source {"v":2,"token":"[toc]"} -->
<details>
<summary>📚 目录（点击展开 / 收起）</summary>

- [🔥 前言](#%E5%89%8D%E8%A8%80)
- [一、功能与默认行为](#features)
- [二、源码入口与宿主装配](#map)
- [三、验证与显式输出](#validation)

</details>
<!-- jobs-toc:end -->

---

## 🔥 <span id="前言">前言</span>

> 当前总行数：35（有效行，不计空行、以 # 开头的行和代码围栏行，代码正文计入）

这是依托同一 JobsOCR 核心的 [**SwiftUI**](https://developer.apple.com/xcode/swiftui/) 窗口示例，用于研究图片输入、结果显示和宿主生命周期。最低 [**MacOS**](https://www.apple.com/macos/) 14；只保留源码、翻译、Info和契约测试，不提供 App、SDK、第二份算法或旧打包启动器。完整核心说明见[核心 README](../../../项目代码/Core/README.md)，各端接入入口见[根 README](../../../../README.md#apple)。

## 一、<span id="features">功能与默认行为</span> <a href="#前言">🔼</a> <a href="#🔚">🔽</a>

| 功能 | 实际源码行为 |
| --- | --- |
| 输入 | 默认加载核心资源包样本；原生文件选择器选图，不改原图片 |
| 识别 | 调用同一 `JobsRustOCR` 桥，显示真实文字、耗时、版本及行；支持取消 |
| 预览 | 默认显示文字框；选择文字行强调对应框，坐标随图片布局转换 |
| 结果 | 文字／行切换、文字选择和复制；错误、空结果、重试分别呈现 |
| 多语言 | 简体、繁体、藏文、英文、日文、法文、西班牙文、德文、俄罗斯文、韩文 |
| 主题 | 白天、黑夜、跟随系统；语言／主题保存本程序偏好，重启恢复 |
| 生命周期 | 图片与结果仅在会话内存；关闭或新任务取消旧任务，忽略迟到回调 |
| 快捷键 | `⌘O`选图、`⌘R`识别、`⌘.`取消、`⇧⌘C`复制；系统文本选择继续可用 |

## 二、<span id="map">源码入口与宿主装配</span> <a href="#前言">🔼</a> <a href="#🔚">🔽</a>

| 路径 | 职责 |
| --- | --- |
| `Sources/JobsOCRDemoApp.swift` | 窗口、菜单、快捷键及自动识别参数 |
| `Sources/OCRDemoModel.swift` | 图片输入、桥接调用、取消、验收JSON输出 |
| `Sources/OCRDemoView.swift`、`Sources/OCRImagePreview.swift` | 界面与文字框 |
| `Sources/OCRLine.swift`、`Sources/OCRPreviewGeometry.swift` | JSON行解码、过滤与框坐标 |
| `Sources/OCRPreferences.swift`、`Resources/Translations.json` | 十语、三主题及偏好 |
| `Sources/JobsOCRDemo-Bridging-Header.h` | 导入唯一Apple桥的公开头 |
| `Info.plist` | `com.jobs.ocr.demo` 与 `JobsOCRDemo` 可执行文件名 |
| `Tests/ContractTests.swift` | 词条、偏好、坐标、无效行过滤，不依赖模型推理 |

使用[本地组件](../CocoaPods/README.md#host)时只需引入 `JobsRustOCR`，它会编译桥并复制模型和样本。窗口目标额外加入 `Sources/*.swift`、桥接头、翻译和 Info.plist。下面的手动步骤用于不依赖组件管理器的宿主。

在自己的 Xcode MacOS App target 中加入所有 `Sources/*.swift`，使用本示例 Bridging Header；按[根说明](../../../../README.md#apple-build)直接编译唯一Rust核心与Apple桥源码，准备并链接匹配Mac架构的官方ONNX Runtime。若采用命令行装配，使用 `swiftc -parse-as-library` 编译这些Swift文件，并链接用 `clang++ -std=c++17 -fobjc-arc` 编译的桥接对象、本地Rust链接输出及ORT；不要沿用已经移除的合并XCFramework／SDK路径。全部机器码只放宿主的仓外构建目录。

把 `Translations.json` 放进App的 `Contents/Resources`。从 `代码/项目代码/Apple/Resource` 模板构造 `JobsRustOCRResources.bundle`，复制唯一 `Models/` 及所用许可后整体放入App资源；Info使用本示例 `Info.plist`。最终运行从Bundle读取资源，不依赖源码树或旧归档目录。

## 三、<span id="validation">验证与显式输出</span> <a href="#前言">🔼</a> <a href="#🔚">🔽</a>

普通启动不自动识别、不自动写文件。显式传入 `--jobs-ocr-auto` 时对内置样本识别；同时提供 `--jobs-ocr-output <实际路径>` 才原子保存真实JSON。失败包含 `ok:false`，不能仅凭文件存在判断成功。

运行已有纯契约时，仅组合 `OCRPreferences.swift`、`OCRLine.swift`、`OCRPreviewGeometry.swift` 与 `Tests/ContractTests.swift`，传入 `Translations.json` 路径；不包含App的 `@main`。在本目录执行，输出到临时目录：

```shell
OCR_EXAMPLE_BUILD="$(mktemp -d "${TMPDIR:-/tmp}/JobsOCR-Example.XXXXXXXX")"
xcrun swiftc Sources/OCRPreferences.swift Sources/OCRLine.swift Sources/OCRPreviewGeometry.swift Tests/ContractTests.swift -o "$OCR_EXAMPLE_BUILD/contracts" &&
  "$OCR_EXAMPLE_BUILD/contracts" Resources/Translations.json
```

2026-11-17 源码从本地归档逐文件校验保全；旧版本已有双架构链接、ARM64桌面GUI35行识别及禁网新进程证据，详见本地 `.项目相关报告/历史证据/README.md`。旧记录不代表当前混排算法优化后的完整App重建／真机／Intel执行或完整十语三主题交互已验。源码没有复制另一套识别实现；后续行为以唯一核心及实际宿主回归为准。

<a id="🔚" href="#前言">我是有底线的➤点我回到首页</a>
