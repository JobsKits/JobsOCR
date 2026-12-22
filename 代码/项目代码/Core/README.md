# JobsOCR：离线 OCR 核心

![Language Rust](https://img.shields.io/badge/language-Rust-0f766e) ![Ocr Offline](https://img.shields.io/badge/OCR-Offline-0369a1)

![Jobs出品，必属精品](https://picsum.photos/1500/400)

<!-- jobs-toc:start -->
<!-- jobs-toc:source {"v":2,"token":"[toc]"} -->
<details>
<summary>📚 目录（点击展开 / 收起）</summary>

- [🔥 前言](#%E5%89%8D%E8%A8%80)
- [一、能力与边界](#scope)
- [二、目录与模块职责](#map)
- [三、模型、依赖与来源](#models)
- [四、C ABI、线程与生命周期](#abi)
- [五、选项、输出与坐标](#options)
- [六、Apple 薄桥源码](#apple-bridge)
- [七、本地研究与验证](#tests)
- [八、与 Apple 原生离线 OCR 对比](#apple-comparison)
  - [8.1、比较对象与版本基线](#apple-baseline)
  - [8.2、功能与工程能力对照](#apple-feature-matrix)
  - [8.3、两张图片的现有本机对照](#apple-measurements)
  - [8.4、这个核心值得保留的理由](#apple-choice)
- [九、已知差异与待核项](#limits)

</details>
<!-- jobs-toc:end -->

---

## 🔥 <span id="前言">前言</span>

> 当前总行数：184（有效行，不计空行、以 # 开头的行和代码围栏行，代码正文计入）

这是一个可嵌入其它工程、可继续二次开发的 [**Rust**](https://www.rust-lang.org/) 图片 OCR 核心。给它本地图片或像素、本地模型和推理运行时，它返回文字、行框、置信度、布局块与 Markdown。它通过 C ABI 供不同语言调用；不含前端页面、后端服务、账户系统或网络识别接口。

## 一、<span id="scope">能力与边界</span> <a href="#前言">🔼</a> <a href="#🔚">🔽</a>

**灵感与算法参考来自 [Datalab 的 Indra OCR](https://github.com/datalab-to/indra)。感谢原作者开放实现与模型资料。** 本项目重新实现处理管线，复用 Indra 权重，不声称训练了新模型，不代表 Datalab 官方产品。自有代码采用 [Apache-2.0](./LICENSE)；模型采用[独立许可证](./Models/LICENSE)。

本目录是核心唯一源码入口。单独编译算法库时使用 `cargo build --locked --lib`，完整构建和契约测试还需要同级的 [CLI](../CLI/main.rs)。各端安装、编译和宿主接入操作集中在[外层 README](../../../README.md)；本页说明核心本身的实现、合同、亮点和限制。

| 能力 | 当前实现 |
| --- | --- |
| 图片输入 | PNG、JPEG、BMP、TIFF、WebP 文件；或 RGBA8 像素与真实行跨度 |
| 预处理 | EXIF 校正（文件入口）、灰度、缩放、倾斜估计、方向识别、裁行与坐标回映 |
| 识别 | 文本检测，base／cjk／rtl／world 脚本分组与模型路由，CTC 解码，可选 n-gram 语言模型，NFC 归一化；拉丁候选疑似遗漏或低置信度片段做局部中日韩脚本复核 |
| 版面 | 阅读顺序、文字聚类、段落拼接、几何表格 HTML、Markdown；不等同完整文档理解 |
| 接入 | Rust API、稳定 C ABI、原生 CLI；附可复用 Apple 图片桥接源码 |
| 离线 | 模型和 [**ONNX Runtime**](https://onnxruntime.ai/) 预先齐备后，识别不访问网络，不依赖 Python |
| 交付 | 可读源码、Cargo.lock、C 头、测试和模型来源；使用者按目标系统本地编译 |

可证实的价值是开放处理管线与二次开发能力：可研究检测后处理、替换兼容模型、修改解码策略和布局，并让不同端使用同一流程。Rust 重写本身不代表精度提高；实际验证范围见[实测范围](../../../README.md#verification)。

## 二、<span id="map">目录与模块职责</span> <a href="#前言">🔼</a> <a href="#🔚">🔽</a>

```text
Core/
├── Cargo.toml / Cargo.lock        # crate 配置与固定依赖
├── src/                          # 唯一算法实现
├── tests/                        # 核心契约、参考数据与 Fixtures
├── Models/                       # 唯一模型目录、上游许可与 SHA256 清单
├── ThirdParty/                   # Indra / ORT / Rust 依赖原始许可
├── LICENSE / NOTICE
└── README.md
```

| 文件／符号 | 负责什么 | 二次开发落点 |
| --- | --- | --- |
| [CLI/main.rs](../CLI/main.rs) `run` | 加载显式 ORT 动态库，取 `GetApi(17)`，调用文件入口，打印或保存 JSON | CLI 参数、动态加载与退出码 |
| [src/lib.rs](./src/lib.rs) `recognize`、`jobs_ocr_*` | Options、输入预算、C ABI、错误 JSON、字符串所有权、按规范模型目录缓存引擎 | 新选项、输出字段、FFI 合同 |
| [src/runtime.rs](./src/runtime.rs) `Model` | 全进程 ORT Environment、张量与模型执行、解码输出读取 | 后端与张量协议；当前 CPU，intra=2／inter=1，关闭 arena 和 memory pattern |
| [src/pixels.rs](./src/pixels.rs) `Gray` | RGBA 转灰度、缩放插值、裁行填充、反色与旋转 | 像素格式与预处理 |
| [src/pipeline.rs](./src/pipeline.rs) `Engine::load`、`Engine::recognize`、`map_box` | 方向／倾斜、检测与必要复检、脚本分组、模型调度、CTC、坐标回映 | 识别主流程、模型加载、取消阶段 |
| [src/routing.rs](./src/routing.rs) `missing_regions`、`coverage`、`crop_probe` | 按字符发射位置与图像墨迹检查未覆盖区域，为局部脚本识别及候选重选提供依据 | 混排漏字优化；不能仅凭覆盖分数证明识别文字正确 |
| [src/lm.rs](./src/lm.rs) `NgramLM` | NPZ 读取、n-gram 回退、有界缓存、CTC prefix beam search | 解码与语言模型；当前没有运行时 `customWords` 参数 |
| [src/layout.rs](./src/layout.rs) `arrange`、`table_html` | 阅读顺序、聚类、几何表格、段落与 Markdown | 布局与导出；学习型表格行／列／单元格头未实现 |
| [接入示例/Apple/MacOS](../../接入示例/Apple/MacOS/README.md) | 共用Apple桥的桌面输入、文字框、复制、十语三主题与纯契约 | 宿主界面示例，不含第二份OCR算法 |
| [C/JobsOCRCore.h](../C/JobsOCRCore.h) | 六个 C 导出及所有权注释 | 跨语言合同；新增接口同步头文件、实现和调用说明 |
| [Apple/Core/JobsRustOCR/JobsRustOCR.mm](../Apple/Core/JobsRustOCR/JobsRustOCR.mm) | 系统图片解码、像素标准化、串行后台任务、主队列回调 | Apple 宿主适配，不复制识别算法 |

[**Mermaid**](https://mermaid.js.org) 模块依赖图：

```mermaid
flowchart TD
    CLI["main.rs：CLI"] --> ABI["lib.rs：C ABI / Rust API"]
    APP["Apple/：图片桥"] --> ABI
    HOST["其它宿主：JNI / FFI / N-API"] --> ABI
    ABI --> PIX["pixels.rs：像素处理"]
    ABI --> PIPE["pipeline.rs：Engine"]
    PIPE --> PIX
    PIPE --> LM["lm.rs：CTC 与语言模型"]
    PIPE --> ROUTE["routing.rs：局部证据与候选覆盖"]
    PIPE --> LAYOUT["layout.rs：布局与导出"]
    PIPE --> RT["runtime.rs：模型执行"]
    LAYOUT --> RT
    RT --> ORT["外部 ONNX Runtime：C API v17"]
    RT --> MODELS["Models/：本地权重"]
```

识别流程图：

```mermaid
flowchart TD
    IN["文件 / RGBA8 输入"] --> CHECK["lib.rs：校验尺寸、跨度、Options"]
    CHECK --> READY{"API / 模型是否有效"}
    READY -->|否| ERROR["ok:false + error"]
    READY -->|是| LOCK["互斥引擎 / 按模型目录复用"]
    LOCK --> PRE["pixels / pipeline：缩放、倾斜与方向"]
    PRE --> DET["检测文字 / 裁行 / 脚本分组"]
    DET --> REC["识别模型 / CTC / 可选 LM"]
    REC --> ROUTE{"routing：局部证据是否需要复识别"}
    ROUTE -->|是| REF["兼容识别器候选重选"]
    REF --> LAYOUT["layout：顺序、块、表格、Markdown"]
    ROUTE -->|否| LAYOUT
    LAYOUT --> MAP["map_box：框映回输入图像"]
    MAP --> OUT["ok:true：文字、行、块与耗时"]
    PRE -."阶段边界取消或执行错误".-> ERROR
    REC -."阶段边界取消或执行错误".-> ERROR
```

修改像素、解码、布局时优先运行对应契约；改变模型需核对张量形状、字符表、分组键和输出语义，不能仅替换同名文件后就宣称兼容。

## 三、<span id="models">模型、依赖与来源</span> <a href="#前言">🔼</a> <a href="#🔚">🔽</a>

> 代码、权重、运行时和样本分别保留作者与许可；开源 Rust 管线不改变第三方权重使用条件。

| 对象 | 固定依据 | 本地记录／作用 |
| --- | --- | --- |
| Indra 算法参考 | 源码提交 `ca81e18f7403435a3545c8c8ae9c4a1cecdd32a4` | [Apache 原文](./ThirdParty/Indra/LICENSE)、[NOTICE](./NOTICE)，第三方参考源码未修改 |
| 模型与语言模型 | [官方模型仓](https://huggingface.co/datalab-to/indra-ocr)，`v1.1.0`，revision `bd02167fdf2005a19962cc15188f8496a2c87d3b` | [manifest](./Models/manifest.json) 的大小与 `verified_sha256`；[修改版 OpenRAIL-M](./Models/LICENSE) 有使用限制，不能概括为所有资产均 Apache |
| 检测与元数据 | `det.onnx`、`meta.json` | 必需，含词表和元数据 |
| 识别模型 | `rec.onnx` 必需；`rec_cjk.onnx`、`rec_rtl.onnx`、`rec_world.onnx` 为对应分组扩展 | 删除扩展文件会改变语言覆盖，不能保留原覆盖承诺 |
| 方向／脚本／顺序 | `orient.onnx`、`script.onnx`、`order.onnx` | 可选模型；缺失会改变相应处理／回退行为 |
| 语言模型 | `lm.npz`、`lm_cjk.npz`、`lm_world.npz` | 可选 n-gram 数据；当前无独立 `lm_rtl.npz` |
| ORT | C API **v17**；历史 Apple 配对运行时 **1.24.2** | [MIT 原文](./ThirdParty/ONNXRuntime/LICENSE)、[官方来源与固定摘要](./ThirdParty/ONNXRuntime/Source.json)；按系统另行准备，不把 API17 当成 ORT 产品版本17 |
| Rust 直接依赖 | `ort`、`image`、`serde`、`serde_json`、`unicode-normalization`、`unicode-width`、`zip`、`half` | [Cargo.toml](./Cargo.toml) 声明，[Cargo.lock](./Cargo.lock) 固定实际版本；[原始许可与摘要](./ThirdParty/RustLicenses/DEPENDENCIES.txt) |
| 扫描样本 | Indra `examples/samples/scan.png`，FinePDFs／OmniParseBench 韩文页 | [样本与来源](../Apple/Resource/JobsRustOCRResources.bundle/SAMPLE-SOURCE.txt)，ODC-BY 1.0 |
| 合成夹具 | [GenerateTextFixture.swift](./tests/Fixtures/GenerateTextFixture.swift) 与 [expected.json](./tests/Fixtures/expected.json) | 本地字体绘制；用于混排覆盖对照，不是全语言评测集 |

2026-11-17 按 manifest 中 13 个上游文件计，模型／元数据／许可约 72.58 MiB，另有 manifest；ONNX／NPZ 是预训练数据，不是自建目标文件。首次准备 Cargo 依赖和原生运行时可能需要联网，正常识别不下载模型。独立复制本目录后，保留这些许可与清单即可追溯资源，不依赖旧开发机路径。

## 四、<span id="abi">C ABI、线程与生命周期</span> <a href="#前言">🔼</a> <a href="#🔚">🔽</a>

| 接口 | 输入／返回／所有权 |
| --- | --- |
| `jobs_ocr_install_ort_api(api)` | 在工作线程开始前串行安装 `OrtGetApiBase()->GetApi(17)`；返回0成功，失败不得继续推理 |
| `jobs_ocr_version()` | 静态 UTF-8 字符串，不能释放 |
| `jobs_ocr_recognize_rgba(...)` | 同步读 RGBA8、宽高、stride、UTF-8 模型路径与可选 JSON |
| `jobs_ocr_recognize_file(...)` | 同步读图片路径和模型路径；处理文件 EXIF，不接受 PDF |
| `jobs_ocr_cancel_all()` | 递增取消代际，检测／行识别等阶段边界合作取消；不能中断正在执行的 ORT kernel |
| `jobs_ocr_string_free(result)` | 每个识别返回值恰好调用一次；禁止宿主 `free/delete`，禁止释放版本字符串 |

- ORT 的代码与 API 表必须保持到进程结束，不能在缓存模型仍使用时卸载。全进程单 Environment、同一模型目录复用单引擎且串行处理；换模型目录会重新加载，当前没有多实例 create/destroy 接口。
- 路径与 options 都是 NUL 终止 UTF-8；Windows 从 UTF-16 明确转换。指针、像素和字符串在同步调用返回前必须有效，Dart／JVM／ArkTS 不可传入可能移动或提前释放的临时内存。
- RGBA 缓冲至少 `stride × height`；stride 至少 `width × 4`。BGRA、YUV 或预乘 Alpha 格式先由宿主转换；透明图片先合成白底。裸指针有效性由调用方负责，Rust 不能验证任意宿主地址。
- 输入不超过 24,000,000 像素、单边 20,000；RGBA可读缓冲不超过128,000,000字节，文件不超过64,000,000字节，文件解码配置128,000,000字节分配上限。这些都是输入预算，不是推理峰值内存上限。
- 宿主从后台队列调用同步接口，UI 线程发布结果；离页取消并用宿主请求代次忽略迟到结果。有效空结果可以是 `ok:true`，不能填入假文字。

## 五、<span id="options">选项、输出与坐标</span> <a href="#前言">🔼</a> <a href="#🔚">🔽</a>

空 options 指针或空字符串使用默认值，JSON 可只覆盖部分字段。

```json
{"max_side":2400,"max_lines":2000,"deskew":true,"orientation":true,"language_model":true,"min_confidence":0.5}
```

| 选项 | 默认／实际行为 |
| --- | --- |
| `max_side` | 2400；初始缩略图限制在512～4096，可触发主流程的高分辨率复检，不是所有张量尺寸的统一上限 |
| `max_lines` | 2000；有效范围1～4000 |
| `deskew`／`orientation` | 均为true；倾斜校正／方向模型处理 |
| `language_model` | true；使用存在的对应 n-gram 数据 |
| `min_confidence` | 0.5；有限数值且在0～1之间 |

成功 JSON 的 `ok` 为true，包含 `engine`、`version`、`text`、`markdown`、`lines`、`blocks`、`width`、`height`、`rotation`、`skew`、`elapsed_ms`、`notes`。每行是 `text/bbox/confidence/script`；每个块是 `label/bbox/text`，当前不返回多候选文字列表。失败为 `ok:false,error`，两种返回都按同一字符串所有权释放。

`bbox=[x0,y0,x1,y1]` 是输入图像左上原点的像素轴对齐框，已逆变换。`width/height` 对应实际送入流程的图像（文件入口已应用 EXIF；Apple 桥已做标准化），不一定是相机原始文件的宽高。`rotation` 是推理采用的顺时针度数，显示框时不能再按它转一次。`elapsed_ms` 是引擎处理耗时，不含宿主完整冷启动与首次模型准备，不能直接当用户等待时间。

## 六、<span id="apple-bridge">Apple 薄桥源码</span> <a href="#前言">🔼</a> <a href="#🔚">🔽</a>

[JobsRustOCR.h](../Apple/Core/JobsRustOCR/JobsRustOCR.h) 提供 `coreVersion`、`sampleImage`、`imageFromData:`、`recognizeImage:completion:`、`recognizeImageData:completion:` 和 `cancel`；[私有头](../Apple/Support/JobsRustOCRPrivate/JobsRustOCRPrivate.h) 引入 ORT 和核心 C 头。桥接层不调用系统文字识别服务。

编码图片用 ImageIO 校正 EXIF 并缩略，UIImage 的八种方向由 UIKit 绘制校正；白底 RGBA8 标准化最长边2400。编码数据上限64 MiB，跨队列前复制；成功回调是核心 JSON 字典，失败是 `com.jobs.ocr` 域 NSError，完成回调总在主队列。后台串行队列、取消代际与 `@finally` 字符串释放负责宿主生命周期。

`../Apple/Resource/JobsRustOCRResources.bundle` 只是可读资源模板，保留 Info、样本与来源。宿主在自己的构建资源目录中复制本目录唯一 `Models/` 到 bundle 的 `Models/`，并带上 LICENSE／NOTICE／第三方许可；不在源码树复制第二套权重。桥只从类所在 bundle 或主 bundle 寻找该资源包，缺失报错，不读取旧开发机目录或联网回退。Apple 历史配对 ORT 1.24.2 的部署基线为 iOS15.1／MacOS14，接入其它运行时须重新核对依赖基线。

[产品桥声明](../JobsRustOCR.podspec)与[本地组件接入示例](../../接入示例/Apple/CocoaPods/README.md)共用现有源码。核心静态库由宿主本地构建，具体编译与链接操作见[外层 Apple 接入](../../../README.md#apple)。

## 七、<span id="tests">本地研究与验证</span> <a href="#前言">🔼</a> <a href="#🔚">🔽</a>

在本目录执行，构建目录从当前进程临时目录解析，产物留在源码树外：

```shell
export CARGO_TARGET_DIR="$(mktemp -d "${TMPDIR:-/tmp}/jobs-ocr-build.XXXXXX")"
cargo test --locked
cargo build --locked --release --bin jobs-ocr
```

已缓存全部依赖时可增加 `--offline`；`--locked` 保持锁文件，不能承诺未准备依赖的机器可离线首次编译。当前声明最低 Rust1.92，实际验证工具链为1.95。

2026-11-17 按实际 `#[test]` 回执计，30项核心测试通过：`core_contract.rs` 5项（行跨度、像素预算、裁行填充、FFI错误、四分之一旋转），`lm_contract.rs` 6项（NPZ、多类型、回退、重复CTC、纠偏、穷举alignment），`layout_contract.rs` 10项（双栏、聚类、段落、表格转义、大页回退及数字语义），`routing.rs` 9项（前中后遗漏、完整覆盖、横线／噪点过滤、局部裁剪／填充、预算、非法输入与字符范围）。这些测试不加载真实 ORT／模型。本地混排回归记录（`.项目相关报告/混排回归/README.md`）另有8张真实推理图片及35行扫描页的前后结果。

同一核心新增的 [mixed_script_e2e.rs](./tests/mixed_script_e2e.rs) 用 [MixedScript 夹具](./tests/Fixtures/MixedScript/expected.json) 检查中文前缀／中段／后缀及英文、代码、数字对照。它需要本地运行时，默认标记 `#[ignore]`，普通 `cargo test` 跳过不算端到端通过。在已设置上述仓外 `CARGO_TARGET_DIR` 的终端中，显式执行：

```shell
JOBS_OCR_RUNTIME='/path/to/libonnxruntime.dylib' \
  cargo test --locked --test mixed_script_e2e -- --ignored --nocapture
```

可用 `JOBS_OCR_MODELS` 显式指定另一模型目录，否则读取本核心的 `Models/`；运行时文件名按目标系统替换。2026-11-17该测试已显式执行通过：8图片段检查、4张控制图整行精确检查；此测试不下载模型，普通测试跳过它不算端到端通过。

默认 crate 只产 Rust `rlib` 供源码编译流程使用；不自动为每次测试生成自建静态或动态发布库。C 宿主需要机器码时，仅在自己的构建环节使用 [Cargo 的 `--crate-type`](https://doc.rust-lang.org/cargo/commands/cargo-rustc.html) 选择 `staticlib` 或 `cdylib`，在仓外生成并链接，不分发成品包、不提交 `.a/.o/.so/.dylib/.dll`。本地编译是执行源码所需步骤，GitHub 上交付的仍是可研究源码。

`strip=false` 保留现有 Apple 工具链兼容策略，避免 rust-objcopy 处理动态宏库后出现 LINKEDIT 不对齐；不修改第三方宏源码绕过此问题。

## 八、<span id="apple-comparison">与 Apple 原生离线 OCR 对比</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

### 8.1、<span id="apple-baseline">比较对象与版本基线</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

核对日期：2026-11-17。本核心当前为 `0.1.0`，与 [**Apple Vision**](https://developer.apple.com/documentation/vision) 的公开 OCR API 比较。Vision 的图片分析在设备上执行，支持离线识别；本核心的价值在源码开放、跨平台共用处理流程和可修改性，不能将“离线”写成独有优势。[Apple 离线处理说明](https://developer.apple.com/documentation/vision/recognizing-text-in-images)

Apple 的基础文字识别、文档结构识别和扫描界面是不同层次，功能表按下列入口区分。这里的最低版本是 API 可用版本，不代表每个版本的识别语言、硬件和输出效果相同。

| 入口 | 官方最低版本 | 比较范围 |
| --- | --- | --- |
| [`VNRecognizeTextRequest`](https://developer.apple.com/documentation/vision/vnrecognizetextrequest) | iOS/iPadOS 13、MacOS 10.15 | 原 Objective-C／Swift 图片文字识别 API；下文的基础请求 |
| [`RecognizeTextRequest`](https://developer.apple.com/documentation/vision/recognizetextrequest) | iOS/iPadOS 18、MacOS 15 | 新 Swift 图片文字识别 API；不等同文档结构请求 |
| [`RecognizeDocumentsRequest`](https://developer.apple.com/documentation/vision/recognizedocumentsrequest) | iOS/iPadOS/MacOS 26 | 从文档图像提取文字、段落、表格、列表及条码层级 |
| [**VisionKit** `DataScannerViewController`](https://developer.apple.com/documentation/visionkit/scanning-data-with-the-camera) | iOS/iPadOS 16 起，仍需检查设备与相机权限 | 相机扫描与交互界面；A12 及以上要求属于此扫描器，不能套到全部 Vision OCR |

### 8.2、<span id="apple-feature-matrix">功能与工程能力对照</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

> “源码有此能力”与“目标设备已经验收”分别判断；本项目说明依据 `src/`、`../C/`、`tests/`，目标端运行范围见根目录说明。

| 对比项 | Jobs Rust OCR 当前核心 | Apple 原生离线 OCR |
| --- | --- | --- |
| 离线与隐私 | 模型、词表、语言模型及运行时准备齐备后，在本机处理图片；核心没有上传图片的接口 | Vision 在设备上执行，支持离线和实时场景；同样不需要将待识别图片上传。[官方说明](https://developer.apple.com/documentation/vision/recognizing-text-in-images) |
| 识别实现是否开源 | 自有 Rust 管线、C ABI、解码、布局与测试提供源码，可研究和修改；自有代码采用 Apache-2.0 | 内置 OCR 引擎和权重是闭源系统实现，公开 API 和示例代码不等于引擎源码开放；不能通过公开 OCR API 修改其内部网络 |
| 许可与资产归属 | 自有代码、第三方依赖及 Indra 模型分别适用自己的许可；模型采用独立修改版 OpenRAIL-M，不因 Rust 重写变成 Apache-2.0，也不等于无条件使用 | 系统框架随 Apple 平台使用；公开示例的许可不等于内置模型和引擎的许可。不能将 Apple 示例代码开放解读为整套 OCR 开源 |
| 跨平台处理合同 | Rust 与 C ABI 可供不同系统共用模型、参数和结果结构。Apple 与 Windows 11 ARM64 已实测识别，Android 仅核心链接，其它端仍待原生运行验证 | 系统 Vision 面向 Apple 平台，不能直接将其内置识别引擎部署到 Android、HarmonyOS、Windows 或 Linux |
| 二次开发颗粒度 | 可修改预处理、检测、CTC、n-gram、阅读顺序及布局；模型替换需满足张量、词表和元数据协议，非任意模型即插即用 | 提供识别等级、语言、纠错等公开配置；不可修改内置解码实现，也没有通过这些 OCR API 替换其内置权重的接口。[文字请求配置](https://developer.apple.com/documentation/vision/recognizetextrequest) |
| 图片输入 | PNG/JPEG/BMP/TIFF/WebP 文件或带真实行跨度的 RGBA8；文件入口处理 EXIF，像素入口由宿主提供正确方向 | 请求处理图像或像素数据；宿主可使用图像、数据和像素缓冲等入口，并明确图像方向。[图像请求处理器](https://developer.apple.com/documentation/vision/vnimagerequesthandler) |
| 输入与资源边界 | 最长边默认 2400；输入≤2400万像素、编码文件≤64MB、单边≤20000；RGBA 缓冲≤128MB，具体校验见 `src/lib.rs` | 没有与本核心完全对应的统一上限承诺；需结合 API、设备资源和业务输入限制评估，不能照搬本核心数字 |
| 结果与坐标 | JSON 包含文字、Markdown、行的文字／置信度／script／bbox，以及块的 `label/bbox/text`；框已逆变换到输入图像左上像素坐标 | 基础请求返回文字观察、候选、置信度和框；使用归一化坐标，通常以左下为原点，显示前应转换。[结果说明](https://developer.apple.com/documentation/vision/vnrecognizedtext)、[坐标说明](https://developer.apple.com/documentation/vision) |
| 多候选文本 | 公共 JSON 暴露每行选定结果，没有供宿主选择的多候选列表 | 基础请求可通过 `topCandidates(_:)` 取得多个候选。[官方 API](<https://developer.apple.com/documentation/vision/vnrecognizedtextobservation/topcandidates(_:)>) |
| 语言范围与检测 | 按 `base/cjk/rtl/world` 路由模型；词表覆盖不等于所有语言均已验收，也不能用界面十语推导识别十语质量 | 可配置优先语言与自动检测；支持集受请求、系统、revision 和 fast/accurate 影响，应运行时查询，避免把一个语言数量写成全部版本保证。[语言查询](https://developer.apple.com/documentation/vision/recognizetextrequest/supportedrecognitionlanguages) |
| 速度／精度模式 | 没有与 Apple 同义的 fast/accurate 档位；可调最长边、行数、最小置信度以及方向／倾斜／LM 开关 | 提供 fast/accurate 取舍；不同等级的支持语言可能不同。[识别等级](https://developer.apple.com/documentation/vision/recognizetextrequest/recognitionlevel-swift.property) |
| 语言纠错 | n-gram 配合 CTC prefix beam search，默认启用，可改源码与语言模型；不是生成式语义纠错 | 提供 `usesLanguageCorrection`。旧指南对中文纠错有额外限制，不能承诺全部语言等效。[官方纠错边界](https://developer.apple.com/documentation/vision/recognizing-text-in-images) |
| 运行时专业词 | 当前公共 Options 无 `customWords` 参数；修改词表或源码属于开发工作 | 提供 `customWords`；需启用语言纠错，且受语言支持约束。[自定义词说明](https://developer.apple.com/documentation/vision/recognizetextrequest/customwords) |
| 方向与倾斜 | 默认启用方向模型及 deskew；返回 `rotation/skew`；输出框已映回原图，宿主不应重复旋转框 | 支持传入图像方向；不应宣称 Apple 没有方向处理，也不能将本核心的显式倾角字段等同其内部实现。[带方向的图像处理](https://developer.apple.com/documentation/vision/vnimagerequesthandler) |
| 阅读顺序 | 可选学习型 order；2～512行使用该布局模型，更多行保留并按几何方式回退；逻辑见 `src/layout.rs` | 基础文字观察不能等同完整文档阅读结构；26 系列文档请求提供文档内容层级，不能将 Apple 全部能力写成只返回无序文字。[文档请求](https://developer.apple.com/documentation/vision/recognizedocumentsrequest) |
| 段落与列表 | 布局分类与 Markdown 生成可修改；当前效果需按业务文档验证 | 文档请求可返回段落与列表。部分中日韩泰语言不提供个别单词列表，层级与分词能力需分别判断。[文档解读](https://developer.apple.com/videos/play/wwdc2025/272/) |
| 表格结构 | 已有几何组表和 HTML 输出；没有实现学习型行／列／单元格头，不保证复杂合并单元格效果 | 26 系列文档请求能返回行列、跨行跨列 cell 和边界；不能写成 Apple 不支持表格。[表格示例](https://developer.apple.com/documentation/vision/recognize-tables-within-a-document) |
| 条码与结构化数据 | 当前核心没有条码识别和邮箱／电话等语义提取 API | Vision 有条码请求；文档请求可结合 DataDetection 提取邮箱、电话等。结构化理解与识字属于不同能力。[文档示例](https://developer.apple.com/documentation/vision/recognize-tables-within-a-document) |
| 导出格式 | 直接返回 UTF-8 JSON，含纯文字及 Markdown，部分表格为 HTML；便于非 Apple 宿主共用 | 返回原生 observation；应用自行序列化 JSON 或导出 Markdown，不能据此称 Apple 无法导出文本 |
| PDF | 当前不接收 PDF 文件，未启用 PDF 文字层与多页 OCR；需宿主另做解析／渲染 | 这里比较的 Vision OCR 请求处理图像；宿主可用 PDFKit 渲染页后识别。已有 PDF 文字层提取不是图片 OCR 的同一件事 |
| 数学与公式 | 未启用可选数学识别，不提供通用公式转 LaTeX 保证 | 本表所核验 OCR API 不构成通用公式转 LaTeX 保证；不能由系统 Math Notes 的产品能力推导同一 OCR API 已开放此功能 |
| 手写 | 当前没有手写专项验收，不承诺任意笔迹准确率 | 图片 OCR 的手写效果应按语言和样本实测。PencilKit 的 `PKDrawing` 笔迹识别是不同输入，`PKStrokeRecognizer` 当前官方文档标 Beta，不能混为已经验收的图片 OCR。[笔迹 API](https://developer.apple.com/documentation/pencilkit/pkstrokerecognizer) |
| 相机与扫描界面 | 核心接收图片／像素，不直接提供相机采集、连续帧追踪或扫描 UI；由宿主实现 | VisionKit 提供扫描界面、引导、高亮和手势；需检查 `isSupported/isAvailable`，相机扫描器要求 A12+，不适用于全部基础 OCR。[扫描说明](https://developer.apple.com/documentation/visionkit/scanning-data-with-the-camera)、[硬件边界](https://developer.apple.com/documentation/visionkit/datascannerviewcontroller/issupported) |
| CPU／GPU／ANE | 当前为 ORT CPU provider，intra2/inter1；没有接入 GPU／ANE provider | 系统调度计算设备，相关请求可查询支持的阶段设备并配置；不可未经实测保证特定 OCR 请求必走 ANE。[计算设备 API](https://developer.apple.com/documentation/vision/vnrequest/supportedcomputestagedevices) |
| 生命周期与取消 | 单引擎串行共享，模型目录切换会重载；代际合作取消在阶段边界生效，不强行中断运行中的 ORT kernel | 提供请求取消及异步／完成回调接口；资源与调度仍由系统实现控制。[请求 API](https://developer.apple.com/documentation/vision/vnrequest) |
| 依赖与体积 | 固定模型约72.58MiB，另需原生 ORT；不分发自建二进制不代表运行时零依赖 | 使用系统 OCR 实现，App 不必再附带本核心同一套权重和 ORT；系统存储／内存／计算开销仍存在 |
| 复现与维护 | 可锁定 Cargo 依赖、模型摘要和流程源码；同样需要目标平台工具链、依赖和回归，不保证跨硬件逐位相同 | 可选择系统支持的 revision；OS、设备和系统实现会影响结果。系统集成成本低，内部实现可控性较少。[revision 配置](https://developer.apple.com/documentation/vision/vnrequest) |
| 分发与开源研究 | 默认分发源码、锁文件、头文件和夹具，使用者本地编译；不将自建 `.a/.o/.so/.dylib` 或 SDK 压缩包作为源码交付前提 | 使用系统 SDK 链接内置框架。公开接口方便集成，不能代替对内部模型／算法源码的研究需求 |
| 精度与性能结论 | Rust 重写不是新模型训练；下面只有两图本机观测，不能概括为全面更快、更准 | 同样需目标设备与业务标注评测；系统原生不自动等于所有图片都更准 |

### 8.3、<span id="apple-measurements">两张图片的现有本机对照</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

已有证据来自 2026-11-17 同一 ARM64 MacOS 27.2.1 的顺序测试。Rust 使用已验证的 `0.1.0` 构建、固定 Indra 模型及 ONNX Runtime 1.24.2 CPU（intra2/inter1）；Vision 使用基础 `VNRecognizeTextRequest` accurate、自动语言检测与纠错，实际返回 revision3，并提供简体中文／英文／韩文提示。原基准程序读取系统默认 revision，并未把它硬编码为3，因此在更新系统重跑不保证仍使用同一 revision。本测试没有比较 `RecognizeDocumentsRequest`。本地逐轮汇总见 `.项目相关报告/Vision对照/summary.json`。

| 输入 | Rust 热中位数 | Vision 热中位数 | 排除首轮后的轮次 |
| --- | --- | --- | --- |
| 中文／英文合成 PNG，1600×500 | 52.84ms | 63.01ms；另一新进程59.79ms | 各3次 |
| 韩文／英文扫描 PNG，1653×2337 | 306.57ms | 362.35ms | 各5次 |

这些是外层墙钟时间，包含图片解码和引擎请求，排除进程启动与写 JSON；双方解码器和内部计算调度不同，不是相同 CPU 预算。Vision 曾出现约33秒首次初始化，另一次新进程首轮约176ms；初始化／缓存状态没有控制，不据此概括正常冷启动。不能将 Rust JSON 内不含全部初始化的 `elapsed_ms` 混入横向耗时比较。本地方法和数据见 `.项目相关报告/Vision对照/对照说明.md`。

以下是修正前的对照基线，合成图一行原文为 `跨平台：iOS Android HarmonyOS`：

| 引擎 | 实际输出 | 此样本可确认的差异 |
| --- | --- | --- |
| Rust／Indra（修正前） | `: iOS Android HarmonyOS` | 遗漏中文前缀 |
| Apple Vision | `跨平台：iOS Android Harmonyos` | 保留中文前缀，末尾大小写有误 |

同日修正路由后，当前Rust核心输出 `跨平台： iOS Android HarmonyOS`，已恢复中文前缀与原英文大小写；中文中段／后缀也通过合成回归，标点后仍有空格差异。[当前结果与验证范围](../../../README.md#verification)。上述耗时对应旧算法，未重跑Vision性能对比，不能沿用为新核心耗时。

其余两行两者均读出；扫描图两者均返回35行，但没有完整人工标注，顺序和部分文字不同，不能将行数相等、置信度或与原 Python 输出相似度当成准确率。Vision 结果采用简单纵向排序，Rust 采用自己的阅读顺序流程，整段拼接不同也不能直接归结为识字差异。上述数据不外推 iPhone 速度、功耗、峰值内存、一般精度或其它语言。两份本地回执位于 `.项目相关报告/Vision对照/` 下的 `rust-chinese.json` 和 `vision-chinese.json`。

### 8.4、<span id="apple-choice">这个核心值得保留的理由</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

只面向 Apple 平台、优先降低接入与维护成本时，系统 Vision 是值得先评估的现成方案；扫描 UI 和26系列文档结构能力也可直接减少宿主工作量。需要跨平台共用模型／结果合同、研究识别过程、修改解码和布局、独立锁定模型版本时，本核心提供系统闭源识别器不能直接提供的源码控制权。

本核心的亮点已经成立在开放、可研究、可移植的实现路径上，无须用未经证明的精度或速度宣传支撑。最终选型仍应在真实目标设备上，以业务标注图片比较错误类型、延迟、内存及能耗；模型公开可下载与源码开放分别遵守各自许可。

## 九、<span id="limits">已知差异与待核项</span> <a href="#前言">🔼</a> <a href="#🔚">🔽</a>

图片核心尚未启用 PDF 文字层、多页组织、数学识别、学习型表格头与图片块提取；不宣称与 Indra 全部能力逐字数值等价。插值、文字簇和布局细节存在差异。原中文混排遗漏／低置信度错读已在8张合成图中修正并检查对照，尚不能保证所有混排、高置信度误读或标点空格完全正确；手写和所有模型语言尚未专项验收。

MacOS ARM64、Windows 11 ARM64 和 iPhone 13 已实测样图识别。各端链接和实际推理的区别见[平台验证范围](../../../README.md#verification)。峰值内存、功耗、取消竞争和宿主完整交互需要独立测试。核心无 UI，十语三主题属于宿主界面要求，不能当成模型准确率承诺。

<a id="🔚" href="#前言">我是有底线的➤点我回到首页</a>
