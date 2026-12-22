# JobsOCR · Apple 本地接入

![Jobs出品，必属精品](https://picsum.photos/1500/400)

<!-- jobs-toc:start -->
<!-- jobs-toc:source {"v":2,"token":"[toc]"} -->
<details>
<summary>📚 目录（点击展开 / 收起）</summary>

- [🔥 前言](#%E5%89%8D%E8%A8%80)
- [一、检查接入示例](#install)
- [二、接入已有应用](#host)

</details>
<!-- jobs-toc:end -->

---

## 🔥 <span id="前言">前言</span>

> 当前总行数：38（有效行，不计空行、以 # 开头的行和代码围栏行，代码正文计入）

[**CocoaPods**](https://cocoapods.org/) 示例面向 iOS 15.1+ 和 [**MacOS**](https://www.apple.com/macos/) 14+。两个本地组件共用同一份模型和桥，安装时不编译 [**Rust**](https://www.rust-lang.org/) 内核。

## 一、<span id="install">检查接入示例</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

| 声明 | 用途 |
| --- | --- |
| [JobsRustOCR.podspec](../../../项目代码/JobsRustOCR.podspec) | 编译产品的 Objective-C++ 图片桥，依赖 `onnxruntime-c`，把完整的 `Models/` 和样本放进 `JobsRustOCRResources.bundle`。宿主最终链接 `libjobs_ocr.a` |
| [JobsOCRExample.podspec](./JobsOCRExample.podspec) | 依赖上面的桥，导出 <u>[**Swift**](https://www.swift.org/)</u> [异步取文本示例](./Core/OCRExample.swift)。只用桥时可省略此组件 |

在本目录执行。已有 [Podfile](./Podfile) 使用 `:integrate_targets => false`，可独立生成并编译两个平台的依赖工程。需已安装 [**Xcode**](https://developer.apple.com/xcode) 和可用的依赖源。

```shell
pod install --no-repo-update
xcodebuild -project Pods/Pods.xcodeproj -scheme JobsOCRExample-macOS -destination 'platform=macOS' build
xcodebuild -project Pods/Pods.xcodeproj -scheme JobsOCRExample-iOS -destination 'generic/platform=iOS Simulator' build
```

默认从源解析 [**ONNX Runtime**](https://github.com/microsoft/onnxruntime)。离线时可在安装前把 `JOBS_ORT_POD` 设为已核验的本地组件目录，目录内应有同版本的 `onnxruntime-c.podspec.json`、`Headers/`、`onnxruntime.xcframework/` 和许可。参考 [1.24.2 官方包与摘要](../../../项目代码/Core/ThirdParty/ONNXRuntime/Source.json)。宿主只选一个运行时来源。

## 二、<span id="host">接入已有应用</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

1、从本目录执行下面的命令构建静态库。按目标选择 `triple`，Apple Silicon 的桌面、模拟器、真机分别使用 `aarch64-apple-darwin`、`aarch64-apple-ios-sim`、`aarch64-apple-ios`。工具链至少 1.92，目标须已安装。其它架构见[源码接入说明](../../../../README.md#apple-build)。

```shell
triple=aarch64-apple-darwin
out="$(mktemp -d)"
cargo rustc --locked --release --lib --crate-type staticlib --target "$triple" \
  --manifest-path ../../../项目代码/Core/Cargo.toml --target-dir "$out" &&
  printf '%s\n' "$out/$triple/release"
```

2、在宿主已有的 `target` 中加入以下两行。假设宿主工程与 JobsOCR 文件夹同级，按实际位置调整相对路径。保留宿主集成设置，在宿主目录执行 `pod install` 并打开生成的工作区。

```ruby
pod 'JobsRustOCR',    :path => '../JobsOCR/代码/项目代码'
pod 'JobsOCRExample', :path => '../JobsOCR/代码/接入示例/Apple/CocoaPods'
```

3、给应用目标的 `Library Search Paths` 保留 `$(inherited)`，按目标 SDK 指向第一步输出的目录。每次更新核心源码后重建对应静态库。不要把真机切片用于模拟器。资源包由组件生成，避免重复添加模型。发布前核对[源码、模型和第三方许可](../../../../README.md#license)。

4、从图片数据识别。回调在主队列执行。页面退出时按宿主策略取消请求并丢弃旧回调。

```swift
import JobsOCRExample

OCRExample.readText(from: imageData) { result in
    switch result {
    case .success(let text):
        print(text)
    case .failure(let error):
        print(error.localizedDescription)
    }
}
```

- iOS 将 [ReadPhoto.swift](../iOS/ReadPhoto.swift) 加进目标，从选图器回调取首个 `PHPickerResult` 调用 `ReadPhoto.recognize(photo) { result in … }`。用户取消时跳过空结果。
- [**MacOS**](https://www.apple.com/macos/) 的[窗口示例](../MacOS/README.md)直接调用桥，加入示例的源文件、桥接头和翻译即可，勿再次编译图片桥。

本机以 `onnxruntime-c` 1.24.2 的本地组件验证了 ARM64 桌面、iOS 真机 SDK 与模拟器 SDK 的编译和链接。桌面用[三行混排图](../../../项目代码/Core/tests/Fixtures/MixedScript/00-OriginalThreeLines.png)实测文字与主队列回调，并核对了空数据错误。iPhone 13（iOS 27.4）通过 [OCRExample](./Core/OCRExample.swift) 分别识别应用内样图和系统文件选择器选取的同一张图，两次主线程回调均返回相同的三行文字。相册选图回调（PHPicker）仍需单独验证。

<a id="🔚" href="#前言" style="font-size:17px; color:green; font-weight:bold;">我是有底线的➤点我回到首页</a>
