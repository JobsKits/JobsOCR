# JobsOCR · 接入示例

![Jobs出品，必属精品](https://picsum.photos/1500/400)

<!-- jobs-toc:start -->
<!-- jobs-toc:source {"v":2,"token":"[toc]"} -->
<details>
<summary>📚 目录（点击展开 / 收起）</summary>

- [🔥 前言](#%E5%89%8D%E8%A8%80)
- [一、按接入对象选择示例](#%E6%8C%89%E6%8E%A5%E5%85%A5%E5%AF%B9%E8%B1%A1%E9%80%89%E6%8B%A9%E7%A4%BA%E4%BE%8B)
- [二、桌面命令行与 Rust](#desktop)
- [三、通过共享宿主接入](#host)
- [四、移动宿主和 Apple 桌面端](#apps)

</details>
<!-- jobs-toc:end -->

---

## 🔥 <span id="前言">前言</span>

> 当前总行数：47（有效行，不计空行、以 # 开头的行和代码围栏行，代码正文计入）

所有示例都使用[同一份内核和模型](../项目代码/Core/README.md)。建议先用[中英混排样本](../项目代码/Core/tests/Fixtures/MixedScript/00-OriginalThreeLines.png)核对输出，再换成自己的图片。桌面命令在 JobsOCR 根目录执行。示例只在本机读取图片。

## 一、<span id="按接入对象选择示例">按接入对象选择示例</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

| 接入对象 | 可直接查看的入口 | 示例做了什么 |
| --- | --- | --- |
| Rust | [Rust](./Rust/src/main.rs) | 注册运行时，解码 RGBA，调用 `recognize` |
| 命令行 | [CLI](./CLI/recognize.mjs) | 从 Node.js 启动原生命令行，检查退出码和 JSON |
| C11 | [C](./C/main.c) | 调用宿主库并手动释放返回值 |
| C++17 | [Cpp](./Cpp/main.cpp) | 使用智能指针自动释放结果 |
| iOS | [系统选图](./Apple/iOS/ReadPhoto.swift) | 读取选中的照片，异步返回文字或错误 |
| [**CocoaPods**](https://cocoapods.org/) | [本地接入](./Apple/CocoaPods/README.md) · [JobsOCRExample.podspec](./Apple/CocoaPods/JobsOCRExample.podspec) | <u>[**Swift**](https://www.swift.org/)</u> 调用同一图片桥，自动装配模型和样本 |
| [**MacOS**](https://www.apple.com/macos/) 窗口 | [桌面示例](./Apple/MacOS/README.md) | 选图、取消、文字框预览、复制 |
| Android | [Java](./Android/ReadText.java) · [Kotlin](./Android/ReadText.kt) | 在工作线程通过 JNI 调用，解析成功和失败结果 |
| 鸿蒙 | [HarmonyOS](./HarmonyOS/ReadText.ets) | 在 Worker 中通过 Native API 读取文字 |
| Dart、Flutter 原生宿主 | [Dart](./Dart/bin/recognize.dart) | 在隔离线程中通过 FFI 调用共享库 |
| Python | [Python](./Python/recognize.py) | 用 ctypes 读取结果字典，失败时返回非零退出码 |

## 二、<span id="desktop">桌面命令行与 Rust</span> <a href="#前言">🔼</a> <a href="#🔚">🔽</a>

先按[命令行构建说明](../../README.md#mac-linux)准备适配本机的 ONNX Runtime。下文的环境变量均由宿主传入。将 `JOBS_OCR_RUNTIME` 设为可加载的运行时动态库绝对路径，将 `JOBS_ORT_LIBRARY` 设为对应链接库绝对路径。[**MacOS**](https://www.apple.com/macos/) 与 Linux 通常可指向同一个文件。Windows 的链接库使用匹配的导入库，运行时 DLL 由宿主提供。

```sh
project="$PWD/代码/项目代码"
examples="$PWD/代码/接入示例"
image="$project/Core/tests/Fixtures/MixedScript/00-OriginalThreeLines.png"
models="$project/Core/Models"
out="$(mktemp -d)"
cargo build --release --locked --manifest-path "$project/Core/Cargo.toml" --target-dir "$out" --bin jobs-ocr
node "$examples/CLI/recognize.mjs" "$out/release/jobs-ocr" "$JOBS_OCR_RUNTIME" "$image" "$models"
cargo run --release --locked --manifest-path "$examples/Rust/Cargo.toml" --target-dir "$out" -- "$image" "$models"
```

CLI 包装器可省略最后两个参数，自动使用仓内样本和模型。独立 Rust 工程通过[相对路径](./Rust/Cargo.toml)引用本仓库的核心，[链接配置](./Rust/build.rs)只用于本机示例构建。

## 三、<span id="host">通过共享宿主接入</span> <a href="#前言">🔼</a> <a href="#🔚">🔽</a>

按[共享宿主构建说明](../项目代码/README.md#host)准备目标系统的宿主动态库，设置 `JOBS_OCR_HOST` 为其绝对路径。请确保宿主库能找到匹配版本的 ONNX Runtime。从上一节沿用 `project`、`examples`、`out`、`image` 和 `models`。

```sh
python3 "$examples/Python/recognize.py" "$JOBS_OCR_HOST" --image "$image" --models "$models"
(
  cd "$examples/Dart" &&
  dart pub get &&
  dart run bin/recognize.dart "$JOBS_OCR_HOST" "$image" "$models"
)
```

Python 需要 3.10+，Dart 需要 3.7+。C 与 C++ 的[示例输出函数](./C/print_text.h)用 json-c 解析 JSON。以下命令适用于装有 pkg-config 和 json-c 的 [**MacOS**](https://www.apple.com/macos/) 或 Linux。

```sh
cc -std=c11 -I "$project/C" "$examples/C/main.c" "$JOBS_OCR_HOST" \
  -Wl,-rpath,"$(dirname "$JOBS_OCR_HOST")" $(pkg-config --cflags --libs json-c) -o "$out/ocr-c"
c++ -std=c++17 -I "$project/C" -I "$project/Cpp" "$examples/Cpp/main.cpp" "$JOBS_OCR_HOST" \
  -Wl,-rpath,"$(dirname "$JOBS_OCR_HOST")" $(pkg-config --cflags --libs json-c) -o "$out/ocr-cpp"
"$out/ocr-c" "$image" "$models"
"$out/ocr-cpp" "$image" "$models"
```

## 四、<span id="apps">移动宿主和 Apple 桌面端</span> <a href="#前言">🔼</a> <a href="#🔚">🔽</a>

- **Apple**　按[桥接说明](../../README.md#apple-build)链接内核和运行时，将模型放进 `JobsRustOCRResources.bundle/Models`。手动集成时加入 [OCRExample.swift](./Apple/CocoaPods/Core/OCRExample.swift)，或按[本地组件说明](./Apple/CocoaPods/README.md#host)导入模块。拿到图片数据后调用 `OCRExample.readText(from: data) { result in ... }`。回调在主队列派发，离开页面时处理取消及迟到回调。
- **Android**　随宿主打包 `libjobsocr_host.so` 和运行时，加入[原生适配器](../项目代码/Android/JobsOCR.java)与 Java 示例。用 `ReadText.submit(worker, image, models)` 获取任务。Kotlin 也可加入扩展，用 `worker.readOcrText(image, models)`。宿主管理线程池，不要在界面线程等待 Future。
- **鸿蒙**　将[模块声明](../项目代码/HarmonyOS/index.d.ts)映射到 `libjobsocr_host.so`。从宿主 Worker 调用 `readText(image, models)`，成功返回文本，失败抛出错误。Android 和鸿蒙均须先把资源解到应用有权读取的本地路径。

[接口测试](../../测试/README.md) · [实测范围](../../README.md#verification) · [项目说明](../../README.md)

<a id="🔚" href="#前言" style="font-size:17px; color:green; font-weight:bold;">我是有底线的➤点我回到首页</a>
