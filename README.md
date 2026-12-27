# JobsOCR · Rust 离线文字识别

![Language Rust](https://img.shields.io/badge/language-Rust-0f766e) ![Ocr Offline](https://img.shields.io/badge/OCR-Offline-0369a1)

![Jobs出品，必属精品](https://picsum.photos/1500/400)

<!-- jobs-toc:start -->
<!-- jobs-toc:source {"v":2,"token":"[toc]"} -->
<details>
<summary>📚 目录（点击展开 / 收起）</summary>

- [🔥 前言](#%E5%89%8D%E8%A8%80)
- [一、识别能力与接入范围](#product-capabilities)
- [二、源码组织与分发方式](#layout)
  - [2.1、模块与核心流程](#flow)
  - [2.2、依赖与运行条件](#versions)
- [三、共同准备与验证](#prepare)
- [四、桌面命令行使用](#desktop)
  - [4.1、MacOS 与 Linux](#mac-linux)
  - [4.2、Windows](#windows)
- [五、C／C++ 等原生宿主接入](#c-abi)
- [六、Apple 原生源码接入](#apple)
  - [6.1、构建、链接与资源](#apple-build)
    - [6.1.1、用 Bazel 同时构建真机和模拟器库](#bazel-ios)
    - [6.1.2、单独构建静态库与接入图片桥](#jobs-toc-heading-14)
  - [6.2、Objective-C 与 Swift 调用](#apple-call)
- [七、Android 源码接入](#android)
- [八、OpenHarmony／HarmonyOS](#harmony)
- [九、Flutter 与 Web](#flutter-web)
- [十、验证范围与后续接入终点](#verification)
- [十一、致谢、源码许可与模型边界](#license)

</details>
<!-- jobs-toc:end -->

---

## 🔥 <span id="前言">前言</span>

> 当前总行数：164（有效行，不计空行、以 # 开头的行和代码围栏行，代码正文计入）

JobsOCR 让原生应用在设备上把图片转成可复制的文字，用 [**Rust**](https://www.rust-lang.org/) 实现同一套离线识别管线。宿主负责图片来源、界面、资源与线程管理。

**支持平台**　MacOS ARM64、Windows 11 ARM64 和 iPhone 13 已实测样图识别。Linux 提供命令行源码，Android 和鸿蒙提供原生接口。详见[各平台验证范围](#verification)。

## 一、<span id="product-capabilities">识别能力与接入范围</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

- **支持平台**　[**MacOS**](https://www.apple.com/macos/) ARM64 已实测离线识别。[**Windows**](https://www.microsoft.com/windows/) 11 ARM64 虚拟机中，ARM64 原生和 x64 兼容模式均通过 8 张样图测试。[**Linux**](https://www.kernel.org/) 提供命令行源码，原生推理待验。
- **移动端接入**　[**iOS**](https://developer.apple.com/ios/) 15.1+ 的图片桥已在 iPhone 13 上识别[三行样图](./官网/sample.png)。[**Android**](https://developer.android.com/) 和 [**HarmonyOS**](https://developer.huawei.com/consumer/cn/) 的 ARM64 接口已编译，真机识别待验。
- **浏览器**　[三维互动演示](./官网/index.html#demo)回放原生引擎的真实样图。点选任一行，可读出文字、坐标与置信度，复制单行或查看纯文字、[**Markdown**](https://markdown.cn) 和 JSON 节选。无需注册、上传或安装模型，暂不支持网页端推理。

- 本地识别 PNG、JPEG、BMP、TIFF、WebP 和 RGBA8，准备模型和运行时后可断网使用。
- 统一输出文本、行框、置信度、布局块与 Markdown。支持中英文混排行的局部复核。
- [官网](./官网/index.html)可逐行对照[真实样本](./官网/index.html#example)、[接入代码](./官网/index.html#guide)和[数据库与版本](./官网/index.html#database)。[工程评分](./官网/index.html#engineering-score)列出五项分值、实测依据与待验项。[完整三维版构建说明](./官网/README.md)。
- [接入示例](./代码/接入示例/README.md)与平台接口分开维护。设备推理覆盖情况见[验证范围](#verification)。

核心原理、能力、参数、限制、源码结构，以及与 [**Apple Vision**](https://developer.apple.com/documentation/vision) 原生离线 OCR 的详细比较，统一见 [JobsOCR 核心说明](./代码/项目代码/Core/README.md)。本页只说明各端如何使用与接入。**本项目的灵感来自 [Datalab 的 Indra OCR](https://github.com/datalab-to/indra)，感谢原项目贡献者公开算法、模型及评测资料。**

## 二、<span id="layout">源码组织与分发方式</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

```text
JobsOCR/
├── bazelw、MODULE.bazel、BUILD.bazel  # iOS 构建入口与目标
├── Bazel/OCR/                   # 规则、隔离构建和运行时校验
├── 代码/
│   ├── 项目代码/
│   │   ├── Core/                # Rust、测试、模型及第三方许可
│   │   ├── CLI/                 # 桌面命令行
│   │   ├── C/、Cpp/              # 原始 ABI、简化接口与结果所有权
│   │   ├── Apple/、Android/、HarmonyOS/
│   │   ├── Dart/、Python/
│   │   └── JobsRustOCR.podspec   # Apple 图片桥和模型声明
│   └── 接入示例/
│       ├── Apple/               # iOS、MacOS、CocoaPods
│       ├── Rust/、CLI/、C/、Cpp/
│       └── Android/、HarmonyOS/、Dart/、Python/
├── 官网/                        # 样本回放与接入指引
├── TODO/TODO.md                 # 待办总述
├── 测试/                        # 各端绑定回归
├── 发布包/                      # 本机调试与离线安装，Git 忽略
├── .项目相关报告/                 # 仅本地保留，Finder 隐藏，Git 忽略
└── README.md、LICENSE、NOTICE
```

从[项目代码](./代码/项目代码/README.md)构建核心，默认 Cargo 库类型为 `rlib`。[构建与发布](./.github/Distribution/README.md)准备 MacOS arm64 和 Linux x86_64 的命令行程序、静态库与 C 头文件。模型和 ONNX Runtime 由宿主按许可另行准备。版本标签触发验收并生成草稿，本地 `发布包/` 与编译缓存整目录忽略。详见[测试入口](./测试/README.md)。

模型权重属于上游资产，`ONNX`／`NPZ` 文件不是本项目的编译产物；它们与源码使用不同许可。来源、固定修订和摘要见 [模型清单](./代码/项目代码/Core/Models/manifest.json)及[第三方说明](./代码/项目代码/Core/README.md#models)。可复用的桌面窗口源码保留在[MacOS 示例](./代码/接入示例/Apple/MacOS/README.md)，仍调用同一核心；旧SDK打包器、重复核心副本与机器码不作为源码入口。

### 2.1、<span id="flow">模块与核心流程</span>

```mermaid
flowchart LR
    A["应用或命令行"] --> B["Apple 图片桥 / 文件接口 / C ABI"]
    B --> C["Rust Core"]
    M["本地模型和 ONNX Runtime"] --> C
    C --> D["方向校正、检测、识别、布局"]
    D --> E["JSON / 文字 / 行框 / Markdown"]
    E --> F["宿主显示或按需保存"]
```

无独立服务端。模型引擎在进程内复用，书写结果文件由宿主显式决定。官网只读取静态样本，不调用设备上的文件接口。

### 2.2、<span id="versions">依赖与运行条件</span>

| 单元 | 要求与依据 | 用途 |
| --- | --- | --- |
| 核心 | [Rust 1.92+](./代码/项目代码/Core/Cargo.toml)，[CI](./.github/workflows/CI.yml) 使用 1.95.0 | 构建库、CLI 与核心测试 |
| 图片与模型 | [image 0.25.10、ort 2.0.0-rc.15](./代码/项目代码/Core/Cargo.lock)，ORT C API v17，本机验证 ORT 1.24.2 | 解码及离线推理 |
| 共享宿主 | [CMake 3.18+ 和 C++17](./代码/项目代码/CMakeLists.txt) | 复用同一份 Rust 静态库和 ORT |
| Apple 接入 | [本地组件声明](./代码/项目代码/JobsRustOCR.podspec)，iOS 15.1+、[**MacOS**](https://www.apple.com/macos/) 14+ | 桥接、运行时和模型资源，宿主链接对应架构的静态库 |
| 语言绑定 | [Dart 3.7+、ffi 2.2.0](./代码/项目代码/Dart/pubspec.yaml)，[Python 3.10+](./代码/项目代码/Python/jobs_ocr.py) | FFI 或 ctypes 接入 |
| 官网 | [Three.js 0.180.0、esbuild 0.25.12、playwright-core 1.56.1](./官网/package.json) | 交互图层与静态站点打包，[浏览器回归](./官网/README.md#verification)另需本机 Chrome |

## 三、<span id="prepare">共同准备与验证</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

需要 Rust 1.92 或更新版本，以及所选平台的链接工具。`Cargo.lock` 固定 Rust 依赖；首次准备依赖可能联网，缓存齐全后可给 Cargo 命令追加 `--offline`。普通识别不下载模型、不访问远端识别服务。需要查看桌面窗口接入时，见[MacOS 源码示例](./代码/接入示例/Apple/MacOS/README.md)；它的主题、语言和结果显示均由宿主管理。

在仓库根目录打开终端，先运行不依赖模型推理的核心测试。下面的目录变量只影响当前终端与子进程，编译结果留在系统临时目录：

```shell
OCR_SOURCE_ROOT="$(pwd -P)"
OCR_BUILD="$(mktemp -d "${TMPDIR:-/tmp}/JobsOCR.XXXXXXXX")"
cargo test --locked --manifest-path "$OCR_SOURCE_ROOT/代码/项目代码/Core/Cargo.toml" --target-dir "$OCR_BUILD"
```

真实识别还需要匹配本机系统／CPU 的 [**ONNX Runtime**](https://onnxruntime.ai/)。当前核心使用 C API **v17**；这不是运行时产品版本号。参考验证使用 ORT 1.24.2。宿主必须确认 `OrtGetApiBase()->GetApi(17)` 非空，并以实际模型推理验证算子兼容。请从[官方安装说明](https://onnxruntime.ai/docs/install/)准备运行时，保留其许可；它不是本项目自有源码。

## 四、<span id="desktop">桌面命令行使用</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

### 4.1、<span id="mac-linux">MacOS 与 Linux</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

在 [**MacOS**](https://www.apple.com/macos/) 或 Linux 本机使用对应架构的动态运行时；MacOS 使用 `.dylib`，Linux 使用 `.so`。将以下两个示例路径替换为实际运行时和图片的绝对路径。从仓根执行：

```shell
OCR_SOURCE_ROOT="$(pwd -P)"
OCR_BUILD="$(mktemp -d "${TMPDIR:-/tmp}/JobsOCR-CLI.XXXXXXXX")"
OCR_RUNTIME='/path/to/libonnxruntime.dylib'
OCR_IMAGE='/path/to/image.png'
cargo build --locked --release --bin jobs-ocr --manifest-path "$OCR_SOURCE_ROOT/代码/项目代码/Core/Cargo.toml" --target-dir "$OCR_BUILD" &&
  "$OCR_BUILD/release/jobs-ocr" "$OCR_RUNTIME" "$OCR_SOURCE_ROOT/代码/项目代码/Core/Models" "$OCR_IMAGE" "$OCR_BUILD/result.json"
```

Linux 将 `OCR_RUNTIME` 换成完整的 `libonnxruntime.so` 路径，其它命令相同。运行时的伴随动态依赖也须可加载；不能把 Apple 运行时直接用于 Linux。省略最后一个输出文件参数时，成功 JSON 输出到标准输出；失败返回非零退出码，具体原因见错误输出与 JSON 的 `error`。

### 4.2、<span id="windows">Windows</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

在 [**Windows**](https://www.microsoft.com/windows) 的 [**PowerShell**](https://learn.microsoft.com/powershell/) 中从仓根执行。示例使用 x64，ARM64 原生程序将 `$OCR_TARGET` 改为 `aarch64-pc-windows-gnullvm`。先准备目标对应的 Rust 标准库、链接器、ORT DLL 和依赖，再填写 DLL 路径。默认识别[官网样图](./官网/sample.png)。

```powershell
$OCR_SOURCE_ROOT = (Get-Location).Path
$OCR_BUILD = Join-Path ([IO.Path]::GetTempPath()) ('JobsOCR-' + [guid]::NewGuid())
$OCR_TARGET = 'x86_64-pc-windows-gnu'
$OCR_RUNTIME = 'C:\path\to\onnxruntime.dll'
$OCR_IMAGE = Join-Path $OCR_SOURCE_ROOT '官网/sample.png'
cargo build --locked --release --bin jobs-ocr --target $OCR_TARGET --manifest-path "$OCR_SOURCE_ROOT/代码/项目代码/Core/Cargo.toml" --target-dir $OCR_BUILD
if ($LASTEXITCODE -ne 0) { throw 'Rust OCR build failed' }
& "$OCR_BUILD/$OCR_TARGET/release/jobs-ocr.exe" $OCR_RUNTIME "$OCR_SOURCE_ROOT/代码/项目代码/Core/Models" $OCR_IMAGE "$OCR_BUILD/result.json"
if ($LASTEXITCODE -ne 0) { throw 'Rust OCR recognition failed' }
Get-Content "$OCR_BUILD/result.json" -Raw -Encoding UTF8 | ConvertFrom-Json | Select-Object -ExpandProperty text
```

DLL 及其依赖必须与进程架构一致。在 Windows ARM64 上运行 x64 程序时也要配套 x64 DLL。MSVC target 尚须另行验证，GNU 静态库不能直接当作 MSVC 库。实际测试环境和识别结果见[验证范围](#verification)。

## 五、<span id="c-abi">C／C++ 等原生宿主接入</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

宿主可选[共享绑定构建说明](./代码/项目代码/README.md#host)，使用 [JobsOCRHost.h](./代码/项目代码/C/JobsOCRHost.h) 或 [C++ 自动释放接口](./代码/项目代码/Cpp/JobsOCR.hpp)。Python 也通过该动态库调用 [JobsOCR.recognize_file](./代码/项目代码/Python/jobs_ocr.py)。

底层公开接口为 [JobsOCRCore.h](./代码/项目代码/C/JobsOCRCore.h)。需要本机共享库时，从仓根指定仓外输出；静态链接则将 `cdylib` 换成 `staticlib`。移动平台还须追加匹配的 `--target` 和链接器配置：

```shell
OCR_SOURCE_ROOT="$(pwd -P)"
OCR_BUILD="$(mktemp -d "${TMPDIR:-/tmp}/JobsOCR-Native.XXXXXXXX")"
cargo rustc --locked --release --lib --crate-type cdylib --manifest-path "$OCR_SOURCE_ROOT/代码/项目代码/Core/Cargo.toml" --target-dir "$OCR_BUILD"
```

宿主链接本地生成库与对应 ORT，下面片段放在已经链接 ORT 的任务函数内，`image_path_utf8`、`model_dir_utf8` 由宿主解析实际路径；动态加载宿主须先从明确路径加载运行时并取得 `OrtGetApiBase`：

```c
#include "JobsOCRCore.h"
#include "onnxruntime_c_api.h"

const OrtApiBase *base = OrtGetApiBase();
const OrtApi *api = base ? base->GetApi(17) : NULL;
if (!api || jobs_ocr_install_ort_api(api) != 0) {
    return; /* 向宿主报告初始化失败。 */
}
char *result = jobs_ocr_recognize_file(image_path_utf8, model_dir_utf8, NULL);
/* 复制或解析 UTF-8 JSON；先检查 ok，再读取 text、lines、blocks、markdown。 */
jobs_ocr_string_free(result);
```

API 在工作线程开始前串行安装，ORT 必须保持加载到进程结束。识别返回的 JSON 由 Rust 分配，恰好调用一次 `jobs_ocr_string_free`，禁止用宿主 `free/delete`。版本静态字符串不释放。RGBA 输入须为真实 RGBA8，包含准确 `stride`；相机 YUV／BGRA、透明预乘图片先在宿主转换。核心串行复用模型引擎；工作队列调用识别，UI 线程显示结果。取消为阶段边界的合作式取消，宿主还须忽略旧任务迟到结果。参数及完整合同见[核心说明](./代码/项目代码/Core/README.md)。

## 六、<span id="apple">Apple 原生源码接入</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

按任务选择 [iOS 选图回调](./代码/接入示例/Apple/iOS/ReadPhoto.swift)、[桌面窗口](./代码/接入示例/Apple/MacOS/README.md)或[本地组件接入](./代码/接入示例/Apple/CocoaPods/README.md)。[**CocoaPods**](https://cocoapods.org/) 方案会编译图片桥并复制样本与完整模型目录，宿主只需另行构建和链接核心静态库。手动集成时按下文设置。选图后的数据读取与结果回调可直接查看[示例实现](./代码/接入示例/Apple/CocoaPods/Core/OCRExample.swift)。

### 6.1、<span id="apple-build">构建、链接与资源</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

#### 6.1.1、<span id="bazel-ios">用 Bazel 同时构建真机和模拟器库</span>

在安装了 [**Xcode**](https://developer.apple.com/xcode/) 与 [**rustup**](https://rustup.rs/) 的 Mac 上，从仓库根目录执行。首次使用时，[启动器](./bazelw)会按[指定版本](./.bazelversion)下载并校验 [**Bazel**](https://bazel.build/)。[构建目标](./BUILD.bazel)在临时目录整理源码，按 `Cargo.lock` 编译，校验 [ONNX Runtime 1.24.2 原始包](./Bazel/OCR/ONNXRuntime.json)，再组装静态库。模型和图片桥仍由宿主提供。

```shell
./bazelw build //:ocr_ios
products="$(./bazelw info bazel-bin)"
ruby .github/Distribution/verify-ios.rb "$products"
printf '%s\n' "$products/JobsOCRCore.xcframework"
```

将输出的 `JobsOCRCore.xcframework` 链接到 iOS 宿主。它包含真机 arm64 与模拟器 arm64、x86_64，已合入 ORT，避免再链接一份运行时。[校验脚本](./.github/Distribution/verify-ios.rb)核对 `JobsOCRCore-build.sha256`，分别链接三个架构目标并检查六个 C 导出和 `OrtGetApiBase`。这一步不安装 App，也不执行模型推理。

AI 同步后，可在产品仓运行 `ruby Bazel/check_consumers.rb "$SDK_1" "$SDK_2"`，参数为任意数量的本地 SDK 根目录，每个目录应包含 `Source/JobsOCR`。该[核对工具](./Bazel/check_consumers.rb)只读比较共享代码、接口、锁与构建规则。脚本差异、平台资源和宿主定制单独审阅。各仓构建及 CI 无需访问其他工作副本。

重复执行同一条构建命令可复用本地结果。若已有官方 NuGet 包，可用 `JOBS_OCR_ORT_ARCHIVE` 指定其绝对路径。已备齐 Bazel、Rust 目标、Cargo 依赖及该归档时，设置 `JOBS_OCR_OFFLINE=1` 可禁止 OCR 构建脚本下载依赖。单独部署 [SDK 版构建规则](./Bazel/OCR/defs.bzl)的消费工程可在其仓内执行 `./bazelw run //:install_ocr`，将 iOS 库和校验文件装入自身的 `Frameworks`。已有产物不一致时备份到本组件的 `.build-rust-ocr`，该入口不生成 MacOS 切片。

#### <span id="jobs-toc-heading-14" data-jobs-toc="v2">6.1.2、单独构建静态库与接入图片桥</span><!-- jobs-toc:heading-end -->

仓内 [Apple 桥接源码](./代码/项目代码/Apple/) 为 [**Objective-C**](https://developer.apple.com/library/archive/documentation/Cocoa/Conceptual/ProgrammingWithObjectiveC/Introduction/Introduction.html)／<u>[**Swift**](https://www.swift.org/)</u> 提供图片解码、后台队列、取消与 JSON 所有权管理。它不依赖系统 OCR。用 [**Xcode**](https://developer.apple.com/xcode/) 准备对应 Apple 工具链；参考 ORT 1.24.2 的最低系统为 iOS 15.1／MacOS 14。示例只生成 ARM64 iOS 真机所需的本地库，不创建 SDK 包：

```shell
OCR_SOURCE_ROOT="$(pwd -P)"
OCR_APPLE_BUILD="$(mktemp -d "${TMPDIR:-/tmp}/JobsOCR-Apple.XXXXXXXX")"
cargo rustc --locked --release --lib --crate-type staticlib --target aarch64-apple-ios --manifest-path "$OCR_SOURCE_ROOT/代码/项目代码/Core/Cargo.toml" --target-dir "$OCR_APPLE_BUILD"
```

模拟器 Apple Silicon 使用 `aarch64-apple-ios-sim`，Intel 模拟器使用 `x86_64-apple-ios`；MacOS 对应 `aarch64-apple-darwin`／`x86_64-apple-darwin`。各目标须先用 `rustup target add <目标>` 准备，不能把真机 ARM64 库用于 ARM64 模拟器。

- 将 `代码/项目代码/Apple/Core/JobsRustOCR/JobsRustOCR.h`、同目录的 `JobsRustOCR.mm` 及 `代码/项目代码/Apple/Support/JobsRustOCRPrivate/JobsRustOCRPrivate.h` 加入宿主，`.mm` 用 Objective-C++／C++17／ARC 编译。
- Header Search Paths 包含 `代码/项目代码/Apple/Core/JobsRustOCR`、`代码/项目代码/Apple/Support/JobsRustOCRPrivate`、`代码/项目代码/C` 及官方 ORT C 头目录。链接该目标生成的 `libjobs_ocr.a` 与官方匹配平台／架构的 ORT；Rust 本地静态库依赖的系统库以工具链实际链接要求为准，不混入其它平台切片。
- 链接 Foundation、ImageIO、CoreGraphics、`c++`，iOS 加 UIKit，MacOS 加 AppKit；ORT 的其它链接项按所选官方制品要求设置，参考 Apple 配对集成弱链接 CoreML。
- 将 `代码/项目代码/Apple/Resource/JobsRustOCRResources.bundle` 复制到仓外宿主构建目录，将唯一的 `代码/项目代码/Core/Models` 整目录复制进该 bundle 的 `Models/`，随后以完整 bundle 加入 App 的 Copy Bundle Resources；不要只把模型散放 App 根目录。仓内只保留轻量模板，缺少模型时桥接会返回明确错误。
- 随最终宿主携带根 `LICENSE`／`NOTICE`、模型许可证及使用到的 ORT／Rust 依赖许可。不要将这些本地组装资源、库或 App 回写源码仓。

### 6.2、<span id="apple-call">Objective-C 与 Swift 调用</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

Objective-C 导入 `JobsRustOCR.h`，图片数据直接使用后台解码入口；完成回调在主队列：

```objective-c
[JobsRustOCR recognizeImageData:imageData completion:^(NSDictionary *result, NSError *error) {
    if (error) {
        return; // 向界面呈现具体错误并允许重试。
    }
    NSString *text = result[@"text"];
    // 显示 text，并按需读取 lines／blocks／markdown。
}];
```

Swift 宿主通过 Bridging Header 导入同一公开头，再调用：

```swift
JobsRustOCR.recognize(data: imageData) { result, error in
    guard error == nil, let result else {
        return
    }
    let text = result["text"] as? String ?? ""
    // 将 text 更新到宿主界面。
}
```

离开页面或开始新任务时调用 `JobsRustOCR.cancel()`，宿主再按自身请求代次过滤迟到回调。桥接将图片统一到白底、朝上、最长边 2400 的像素图；其输出坐标属于这张标准化图，显示框时按实际图片布局缩放。核心文件接口输出原输入图坐标，两者不要混用。相机、照片权限与多页组织由宿主实现。

## 七、<span id="android">Android 源码接入</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

准备已有 [**Android NDK**](https://developer.android.com/ndk) 和 Rust `aarch64-linux-android` target。下面的 `OCR_ANDROID_CLANG` 为用户选择的 `aarch64-linux-android<API>-clang` 完整路径，API 与宿主 minSdk、Rust、ORT 对齐；参考验收采用 NDK r28c／API24：

```shell
OCR_SOURCE_ROOT="$(pwd -P)"
OCR_ANDROID_BUILD="$(mktemp -d "${TMPDIR:-/tmp}/JobsOCR-Android.XXXXXXXX")"
: "${OCR_ANDROID_CLANG:?请设置已有NDK的ARM64 API clang完整路径}"
CARGO_TARGET_AARCH64_LINUX_ANDROID_LINKER="$OCR_ANDROID_CLANG" cargo rustc --locked --release --lib --crate-type cdylib --target aarch64-linux-android --manifest-path "$OCR_SOURCE_ROOT/代码/项目代码/Core/Cargo.toml" --target-dir "$OCR_ANDROID_BUILD"
```

将本地产生的 `.so` 与匹配 ORT 放宿主 ARM64 原生库目录，通过 JNI 管理像素／路径／工作队列及 JSON 释放；模型从 assets 准备到实际可读文件目录后再传入核心。[Java 入口](./代码/项目代码/Android/JobsOCR.java)与 [JNI](./代码/项目代码/Android/JobsOCRJNI.cpp) 通过[共享宿主库](./代码/项目代码/README.md#host)接入。采用随仓 JNI 时，上一段改用 `--crate-type staticlib`，随后传入该静态库构建 `libjobsocr_host.so`。已有 ARM64 桥接编译、桌面 JVM 真图和此前的核心链接验证，Android App 实机推理待验。Android 16KiB 内存页兼容还须同时检查宿主、ORT 及全部原生依赖，不能只看本核心。

## 八、<span id="harmony">OpenHarmony／HarmonyOS</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

现有源码检查使用 Rust `aarch64-unknown-linux-ohos`，完整链接须有目标系统的 clang、sysroot 及可提供 ORT C API v17 的原生运行时，参考 [Rust 官方目标说明](https://doc.rust-lang.org/rustc/platform-support/openharmony.html)。它不等于任意 HarmonyOS SDK／设备均已兼容。已有工具链下可从仓根执行以下待目标系统验收的构建：

```shell
OCR_SOURCE_ROOT="$(pwd -P)"
OCR_OHOS_BUILD="$(mktemp -d "${TMPDIR:-/tmp}/JobsOCR-OHOS.XXXXXXXX")"
: "${OCR_OHOS_CLANG:?请设置已有OHOS clang完整路径}"
: "${OCR_OHOS_SYSROOT:?请设置已有OHOS sysroot完整路径}"
CARGO_TARGET_AARCH64_UNKNOWN_LINUX_OHOS_LINKER="$OCR_OHOS_CLANG" \
CARGO_ENCODED_RUSTFLAGS="$(printf '%s\037%s\037%s\037%s' '-C' 'link-arg=--target=aarch64-linux-ohos' '-C' "link-arg=--sysroot=$OCR_OHOS_SYSROOT")" \
  cargo rustc --locked --release --lib --crate-type cdylib --target aarch64-unknown-linux-ohos --manifest-path "$OCR_SOURCE_ROOT/代码/项目代码/Core/Cargo.toml" --target-dir "$OCR_OHOS_BUILD"
```

ArkTS 使用 [Native API 模块](./代码/项目代码/HarmonyOS/JobsOCRModule.cpp)和[类型声明](./代码/项目代码/HarmonyOS/index.d.ts)。采用随仓模块时，上一段改用 `--crate-type staticlib`，使用 OHOS 工具链编译[共享宿主库](./代码/项目代码/README.md#host)。已完成 ARM64 桥接目标文件编译，完整 HAP 和设备推理待验。系统 MindSpore Lite 不能直接作为 ORT API 表注入，改后端需要新增实现与数值回归。

## 九、<span id="flutter-web">Flutter 与 Web</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

[**Flutter**](https://flutter.dev/) iOS 可通过 MethodChannel 调用上述 Apple 源码桥接；既有 Jobs Flutter Demo 自带核心源码与插件，模拟器曾完成同图真实识别，具体状态见[验证范围](#verification)。它是外部宿主，不属于本核心目录；使用其现有源码入口，不依赖本机 OCR 旧产物路径。新宿主也可自行用 [**Dart FFI**](https://dart.dev/interop/c-interop) 接 C ABI，但须固定原生缓冲生命周期、后台执行并归还 Rust 字符串。

[Dart FFI](./代码/项目代码/Dart/lib/jobs_ocr.dart) 通过宿主提供的 `DynamicLibrary` 工作。桌面 Dart 已做真实图片测试，Flutter 移动端需要独立构建共享库并配置资源。Web／WASM 当前没有实现或验证；浏览器不能加载本机动态库，不能把 Rust 跨平台源码等同于已经支持网页。

## 十、<span id="verification">验证范围与后续接入终点</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

[**Bazel** 的 iOS 本地验收](#bazel-ios)使用 8.5.0、Rust 1.95.0 和 Xcode 27.3，三个目标都完成了 C 接口链接。下表的 iPhone 识别记录属于原有宿主验收，当前新构建的库仍需上机复核。

> 历史证据与当前编译结果分开记录。完整本地盘点见 `.项目相关报告/README.md`，该目录不随源码分发。

| 平台 | 已有证据 | 尚需验证 |
| --- | --- | --- |
| Rust 纯核心 | 30项核心契约、8图真实推理、35行扫描内容回归通过 | 仅覆盖记录的样本与本机系统，完整准确率／功耗／内存另验 |
| [**MacOS**](https://www.apple.com/macos/) | ARM64 本地组件链接及三行混排图实测，窗口示例编译链接和 4 组契约通过。另有 CLI 扫描、中文图禁网识别及两图 Vision 对照 | 完整窗口交互、Intel 实机、更多样本 |
| iOS | 选图入口与两个组件通过 ARM64 模拟器和真机 SDK 编译链接。在 iPhone 13（iOS 27.4）上，签名测试应用通过 [OCRExample](./代码/接入示例/Apple/CocoaPods/Core/OCRExample.swift) 分别识别包内样图和系统文件选择器选取的[同一张图](./官网/sample.png)。两次主线程回调的三行文字均与[官网回放](./官网/sample-lines.json)逐字一致。系统文件选图也已在 iOS 27.3 模拟器通过 | 相册选图（PHPicker）、断网冷启动、取消与资源生命周期 |
| Android ARM64 | NDK 核心链接、符号／ELF 核验及 JNI 目标文件编译 | ORT、整机链接与设备离线推理 |
| Windows | 在 VMware 的 Windows 11 专业版 ARM64（10.0.26300）中，ARM64 原生与 x64 兼容模式分别加载对应的 ONNX Runtime 1.24.2 DLL。两个版本各识别 [8 张样图](./代码/项目代码/Core/tests/Fixtures/MixedScript/expected.json)，16 次输出文字均与基线一致。[官网样图](./官网/sample.png)三行文字与[回放](./官网/sample-lines.json)逐字一致 | 原生 x64 系统、MSVC 构建及正式分发包 |
| Linux／OHOS | 指定 target 源码检查 | 目标系统完整链接、运行时及设备推理 |
| Web | 未实现 | WASM 后端、浏览器适配与验证 |

[下一步](./TODO/TODO.md) · [接口测试与绑定回归](./测试/README.md#bindings)

新增宿主应记录模型摘要、运行时、系统／架构、实际图片与结果，至少验证断网冷启动、真实识别、空结果、错误、取消与迟到回调。构建通过不代替运行，少量样本也不代表全部语言准确率。需要界面时，由宿主提供自己的主题、多语言、空态与重试。

## 十一、<span id="license">致谢、源码许可与模型边界</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

Rust 实现参考 [**Indra OCR**](https://github.com/datalab-to/indra) 的检测、裁行、识别和文字解码流程，项目与 Datalab 无隶属关系，也不表示得到官方背书。自有源码采用 [Apache-2.0](./LICENSE)，保留[来源声明](./NOTICE)。

复用模型来自 [datalab-to/indra-ocr](https://huggingface.co/datalab-to/indra-ocr)，固定修订见模型 manifest，采用独立的修改版 OpenRAIL-M；**源码开源不代表模型也采用 Apache-2.0**。算法参考、权重、ORT、Rust 依赖和样本分别保留原归属与许可，详见[第三方说明](./代码/项目代码/Core/README.md#models)。模型替换须满足当前张量／词表合同并重新验证，Rust 重写不改变上游模型许可。

<a id="🔚" href="#前言" style="font-size:17px; color:green; font-weight:bold;">我是有底线的➤点我回到首页</a>
