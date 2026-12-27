# JobsOCR · 测试入口

![Jobs出品，必属精品](https://picsum.photos/1500/400)

<!-- jobs-toc:start -->
<!-- jobs-toc:source {"v":2,"token":"[toc]"} -->
<details>
<summary>📚 目录（点击展开 / 收起）</summary>

- [🔥 前言](#%E5%89%8D%E8%A8%80)
- [一、新增语言绑定的回归](#bindings)
- [二、官网互动演示](#demo)

</details>
<!-- jobs-toc:end -->

---

## 🔥 <span id="前言">前言</span>

> 当前总行数：23（有效行，不计空行、以 # 开头的行和代码围栏行，代码正文计入）

这里汇总 JobsOCR 识别、混排、各语言接口与[官网回放](#demo)的回归检查。

## 一、<span id="bindings">新增语言绑定的回归</span> <a href="#前言">🔼</a> <a href="#🔚">🔽</a>

在工程根运行下列命令。Rust 的[契约测试](../代码/项目代码/Core/tests/core_contract.rs)与样本留在 Cargo 工程内。

```sh
out="$(mktemp -d)"
cargo test --locked --manifest-path 代码/项目代码/Core/Cargo.toml --target-dir "$out"
```

[混排端到端测试](../代码/项目代码/Core/tests/mixed_script_e2e.rs)需要模型与对应平台的运行时。构建、接口测试和真实识别的结论分别记录，参见[验证范围](../README.md#verification)。

按[共享宿主构建](../代码/项目代码/README.md#host)准备目标架构动态库后，把 `JOBS_OCR_HOST` 设为完整路径。下例从产品根执行，使用本机安装的 Python 3.10+ 与 Dart 3.7+。测试需要可信的 ONNX Runtime 及随核心保留的模型。

```sh
project="$PWD/代码/项目代码"
models="$project/Core/Models"
image="$project/Core/tests/Fixtures/MixedScript/00-OriginalThreeLines.png"
PYTHONPATH="$project/Python" python3 测试/绑定回归/check_ocr.py "$JOBS_OCR_HOST" "$image" "$models"
dart pub get --directory "$project/Dart"
dart --packages="$project/Dart/.dart_tool/package_config.json" 测试/绑定回归/check_ocr.dart "$JOBS_OCR_HOST" "$image" "$models"
```

[Java 回归](./绑定回归/CheckOCR.java)需要在桌面共享库编译时同时添加 [JNI](../代码/项目代码/Android/JobsOCRJNI.cpp)，以及目标 JDK 的平台头和通用头。在仓库根执行以下命令，`JOBS_OCR_JNI_DIR` 指向含 JVM 目标动态库的目录。

```sh
out="$(mktemp -d)"
javac -encoding UTF-8 -d "$out" "$project/Android/JobsOCR.java" 测试/绑定回归/CheckOCR.java
java "-Djava.library.path=$JOBS_OCR_JNI_DIR" -cp "$out" CheckOCR "$image" "$models"
```

桌面 JVM 测试只覆盖参数、路径转换和核心调用。Android 与 HarmonyOS 须分别通过目标 SDK 构建、整机链接和真机验证。

## 二、<span id="demo">官网互动演示</span> <a href="#前言">🔼</a> <a href="#🔚">🔽</a>

在产品根目录按[构建说明](../官网/README.md#verification)安装依赖，运行 `npm --prefix 官网 test`。[浏览器回归](./官网/demo.mjs)在临时目录导出静态站点，拦截请求并仅从本地六份公开资源响应。验证真图行框、选行联动、三种结果格式、按键和触控、视角拖动、减少动态效果及降级。剪贴板使用测试替身。结果只说明网页回放和示例可操作，不计入设备识别或线上部署验收。

<a id="🔚" href="#前言" style="font-size:17px; color:green; font-weight:bold;">我是有底线的➤点我回到首页</a>
