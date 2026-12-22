# JobsOCR · 项目代码

![Jobs出品，必属精品](https://picsum.photos/1500/400)

<!-- jobs-toc:start -->
<!-- jobs-toc:source {"v":2,"token":"[toc]"} -->
<details>
<summary>📚 目录（点击展开 / 收起）</summary>

- [🔥 前言](#%E5%89%8D%E8%A8%80)
- [一、接口与工程入口](#%E6%8E%A5%E5%8F%A3%E4%B8%8E%E5%B7%A5%E7%A8%8B%E5%85%A5%E5%8F%A3)
- [二、构建共享宿主接口](#host)

</details>
<!-- jobs-toc:end -->

---

## 🔥 <span id="前言">前言</span>

> 当前总行数：30（有效行，不计空行、以 # 开头的行和代码围栏行，代码正文计入）

[Rust 核心](./Core/README.md)以 [Cargo 清单](./Core/Cargo.toml)和[锁文件](./Core/Cargo.lock)固定构建。只有一套模型、推理逻辑和 Rust 导出。没有内嵌的独立产品。第三方许可与模型清单随 Core 保留，宿主按平台另备 ONNX Runtime。详见[模型边界](./Core/README.md#models)。

## 一、<span id="接口与工程入口">接口与工程入口</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

| 入口 | 用途 |
| --- | --- |
| [Core](./Core/README.md) | 模型、Rust 算法、像素预算、布局、JSON 合同和契约测试 |
| [CLI](./CLI/main.rs) | MacOS、Linux、Windows 命令行壳。Cargo 使用同级路径构建 |
| [C](./C/JobsOCRCore.h) | 底层六个导出。宿主安装 ORT API v17，主动释放 JSON |
| [Cpp](./Cpp/JobsOCR.hpp) | C++17 自动释放结果。共用 [Host 实现](./Cpp/JobsOCRHost.cpp)与[简化 C 入口](./C/JobsOCRHost.h) |
| [Apple](./Apple/Core/JobsRustOCR/JobsRustOCR.h) | iOS 和 MacOS 复用 Objective-C++ 图片桥，<u>[**Swift**](https://www.swift.org/)</u> 可直接使用桥接头或导入[本地组件](./JobsRustOCR.podspec)，见[安装示例](../接入示例/Apple/CocoaPods/README.md) |
| [Android](./Android/JobsOCR.java) | Java 和 Kotlin 通过 [JNI](./Android/JobsOCRJNI.cpp)传入 UTF-8 路径，保留[混淆规则](./Android/consumer-rules.pro) |
| [HarmonyOS](./HarmonyOS/JobsOCRModule.cpp) | Native API 导出同步识别和取消，配套 [ArkTS 声明](./HarmonyOS/index.d.ts) |
| [Dart](./Dart/lib/jobs_ocr.dart) | 原生 Flutter 或 Dart 使用 FFI，在工作 isolate 解析 JSON |
| [Python](./Python/jobs_ocr.py) | 标准库 ctypes 在后台调用同一动态库，返回字典 |

## 二、<span id="host">构建共享宿主接口</span> <a href="#前言">🔼</a> <a href="#🔚">🔽</a>

从本目录运行。先设置 `JOBS_ORT_LIBRARY` 和 `JOBS_ORT_INCLUDE`，分别指向同一可信 ORT 版本的链接库及含 `onnxruntime_c_api.h` 的头目录，使用绝对路径。下例供 MacOS 或 Linux 本机构建。静态库名按实际 Rust 目标调整。

```sh
out="$(mktemp -d)"
cargo rustc --locked --release --manifest-path Core/Cargo.toml --target-dir "$out/rust" --lib --crate-type staticlib &&
  cmake -S . -B "$out/host" -DCMAKE_BUILD_TYPE=Release \
    -DJOBS_OCR_CORE="$out/rust/release/libjobs_ocr.a" \
    -DJOBS_ORT_LIBRARY="$JOBS_ORT_LIBRARY" -DJOBS_ORT_INCLUDE="$JOBS_ORT_INCLUDE" &&
  cmake --build "$out/host" --config Release
```

[构建入口](./CMakeLists.txt)要求 CMake 3.18+ 和 C++17。可复用同平台[发布包](../../.github/Distribution/README.md)里的 `lib/libJobsOCRCore.a`。分发时随宿主配置本机运行时的查找路径与许可，不能依赖构建机的目录。移动端另需目标系统对应的 Rust 静态库、SDK 工具链文件及 ORT。Android 载入 `libjobsocr_host.so`，HarmonyOS 注册同名模块并链接 `libace_napi.z.so`。Apple 原生宿主可直接用[图片桥](../../README.md#apple)，无需额外引入共享宿主库。

- 每个进程选择一套初始化入口。简化接口首次调用时取得已链接运行时的 API v17。动态库保持加载到进程退出。
- 文件接口接收图片、模型目录的 UTF-8 路径。路径不能含 NUL，JNI 和 ArkTS 入口每项最多 4095 字节。移动端请先将资源解包到应用可读目录。
- 每次调用先检查运行时错误，再检查 JSON 的 `ok`。C 宿主用 `jobs_ocr_host_free` 释放简化接口结果，C++ 所有者、Dart、Python、JNI 和 Native API 在内部处理释放。
- 文件调用同步执行。请在后台工作线程或 isolate 使用，进程级取消需另一线程发起，结果返回后由宿主丢弃迟到回调。

[接入示例](../接入示例/README.md) · [各端调用](../../官网/index.html#guide) · [验收方式](../../测试/README.md)

<a id="🔚" href="#前言" style="font-size:17px; color:green; font-weight:bold;">我是有底线的➤点我回到首页</a>
