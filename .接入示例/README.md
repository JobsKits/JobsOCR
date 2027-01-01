# JobsOCR · 接入指南

![Jobs出品，必属精品](https://picsum.photos/1500/400)

<!-- jobs-toc:start -->
<!-- jobs-toc:source {"v":2,"token":"[toc]"} -->
<details>
<summary>📚 目录（点击展开 / 收起）</summary>

- [🔥 前言](#%E5%89%8D%E8%A8%80)
- [一、CLI · MacOS 与 Linux](#cli)
- [二、CLI · Windows](#windows)
- [三、Rust](#rust)
- [四、C11](#c)
- [五、C++17](#cpp)
- [六、Apple · CocoaPods](#pods)
- [七、iOS · Swift](#ios)
- [八、MacOS · Objective-C](#macos)
- [九、Android · Java / Kotlin](#android)
- [十、HarmonyOS · ArkTS](#harmony)
- [十一、Dart / Flutter 原生端](#dart)
- [十二、Python](#python)

</details>
<!-- jobs-toc:end -->

---

## 🔥 <span id="前言">前言</span>

> 当前总行数：127（有效行，不计空行、以 # 开头的行和代码围栏行，代码正文计入）

各端在本机调用同一识别核心，官网仅回放样本。先准备[模型](../项目代码/Core/Models/manifest.json)与目标架构的 ONNX Runtime API v17，使用[三行混排图](../项目代码/Core/tests/Fixtures/MixedScript/00-OriginalThreeLines.png)验证 ok、text、lines。下文 image 和 models 指图片与模型目录的实际路径。桌面命令从项目根运行。

[离线网页](./index.html) · [接口参考](./api.html) · [项目代码](../项目代码/README.md) · [测试说明](../.测试/README.md)

## 一、<span id="cli">CLI · MacOS 与 Linux</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

安装 Rust 1.92+，把 OCR_RUNTIME 设为 ONNX Runtime 动态库路径。省略最后的输出参数时 JSON 写到标准输出，失败应核对退出码和 error。

<details><summary>CLI · MacOS 与 Linux接入示例</summary>

```shell
out="$(mktemp -d)"
cargo build --release --locked --manifest-path 项目代码/Core/Cargo.toml --target-dir "$out" --bin jobs-ocr
"$out/release/jobs-ocr" "$OCR_RUNTIME" 项目代码/Core/Models 项目代码/Core/tests/Fixtures/MixedScript/00-OriginalThreeLines.png
```

</details>

## 二、<span id="windows">CLI · Windows</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

按[目标工具链说明](../README.md#windows)准备匹配架构的链接器、运行时 DLL 和依赖，将 OCR_RUNTIME 指向 DLL 并用 PowerShell 执行。

<details><summary>CLI · Windows接入示例</summary>

```powershell
cargo build --release --locked --manifest-path 项目代码/Core/Cargo.toml --target-dir Build --bin jobs-ocr
& ./Build/release/jobs-ocr.exe $env:OCR_RUNTIME 项目代码/Core/Models 项目代码/Core/tests/Fixtures/MixedScript/00-OriginalThreeLines.png
if ($LASTEXITCODE -ne 0) { throw "识别失败" }
```

</details>

## 三、<span id="rust">Rust</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

在 Cargo.toml 中用 path 指向[核心](../项目代码/Core/Cargo.toml)，引入同版 image、ort 及运行时链接库。保持运行时已加载，注册 API 后将图片转换为灰度输入，读取 result.text。参数顺序为图片、模型目录。

<details><summary>Rust接入示例</summary>

```rust
use jobs_ocr::{Options, jobs_ocr_install_ort_api, pixels::Gray, recognize};
use std::{env, error::Error, path::Path};

unsafe extern "system" {
    fn OrtGetApiBase() -> *const ort::sys::OrtApiBase;
}

fn main() -> Result<(), Box<dyn Error>> {
    let args: Vec<_> = env::args_os().skip(1).collect();
    let [image, models] = &args[..] else {
        return Err("usage: jobs-ocr-example <image> <models>".into());
    };
    // The linked library retains ownership of the API table for the entire process.
    unsafe {
        let base = OrtGetApiBase().as_ref().ok_or("missing ONNX Runtime")?;
        let api = (base.GetApi)(17);
        if api.is_null() || jobs_ocr_install_ort_api(api.cast()) != 0 {
            return Err("ONNX Runtime API v17 unavailable".into());
        }
    }

    let rgba = image::open(image)?.to_rgba8();
    let width = rgba.width() as usize;
    let gray = Gray::rgba(rgba.as_raw(), width, rgba.height() as usize, width * 4)?;
    let result = recognize(gray, Path::new(models), Options::default())?;
    println!("{}", result.text);
    Ok(())
}
```

</details>

## 四、<span id="c">C11</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

按[共享库说明](../项目代码/README.md#host)构建并链接 jobsocr_host，添加项目代码/C 头文件目录。路径使用 UTF-8，返回空指针表示运行时不可用，JSON 由调用方检查后释放一次。

<details><summary>C11接入示例</summary>

```c
#include "JobsOCRHost.h"
#include <stdio.h>
void read_image(const char *image, const char *models) {
    char *json = jobs_ocr_host_file(image, models, NULL);
    if (!json) return;
    puts(json);
    jobs_ocr_host_free(json);
}
```

</details>

## 五、<span id="cpp">C++17</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

沿用 C 共享库，将 C 和 Cpp 加入头文件搜索目录，使用智能指针管理结果。只在智能指针有效期间解析 JSON。

<details><summary>C++17接入示例</summary>

```cpp
#include "JobsOCR.hpp"
#include <iostream>
void read_image(const char *image, const char *models) {
    auto result = jobs_ocr::recognizeFile(image, models);
    if (result) std::cout << result.get();
}
```

</details>

## 六、<span id="pods">Apple · CocoaPods</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

按[桥接构建](../README.md#apple-build)链接同架构的 libjobs_ocr。把本地 [podspec](../项目代码/JobsRustOCR.podspec) 加入宿主，路径相对 Podfile。安装后打开工作空间，检查运行时和 JobsRustOCRResources.bundle/Models 可读。

<details><summary>Apple · CocoaPods接入示例</summary>

```ruby
pod 'JobsRustOCR', :path => '../JobsOCR/项目代码'
```

</details>

## 七、<span id="ios">iOS · Swift</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

iOS 15.1+ 按前节接入。获取经授权选取的图像数据 data 后提交识别。主线程回调检查 error 与 text，退出页面调用 JobsRustOCR.cancel()，避免显示过期结果。

<details><summary>iOS · Swift接入示例</summary>

```swift
import JobsRustOCR
JobsRustOCR.recognize(data: data) { result, error in
    if let error { print(error); return }
    print(result?["text"] as? String ?? "")
}
```

</details>

## 八、<span id="macos">MacOS · Objective-C</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

MacOS 14+ 链接 AppKit 与同一桥。用组件内样图检查资源复制和异步回调，再换成用户选择的 NSImage。

<details><summary>MacOS · Objective-C接入示例</summary>

```objective-c
@import JobsRustOCR;
NSImage *image = [JobsRustOCR sampleImage];
if (image) {
    [JobsRustOCR recognizeImage:image completion:^(NSDictionary *value, NSError *error) {
        NSLog(@"%@", error ?: value[@"text"]);
    }];
}
```

</details>

## 九、<span id="android">Android · Java / Kotlin</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

放入[原生适配器](../项目代码/Android/JobsOCR.java)，按 ABI 打包 libjobsocr_host.so 与运行时。先把模型解到应用私有目录。Java 工作线程池或 Kotlin 的 IO 调度器调用同一静态方法。

<details><summary>Android · Java / Kotlin接入示例</summary>

```java
import com.jobs.ocr.JobsOCR;
worker.submit(() -> {
    String json = JobsOCR.recognizeFile(image, models);
    return new org.json.JSONObject(json).getString("text");
});
```

</details>

在后台处理 Future 的异常，更新界面前回到主线程。

## 十、<span id="harmony">HarmonyOS · ArkTS</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

把[声明](../项目代码/HarmonyOS/index.d.ts)映射到 libjobsocr_host.so，随包带入同架构运行时。在 Worker 中传本地路径，核对返回消息后再通知页面。

<details><summary>HarmonyOS · ArkTS接入示例</summary>

```typescript
import * as ocr from 'libjobsocr_host.so';
interface Reply { ok: boolean; text?: string; error?: string }
function readText(image: string, models: string): string {
  const reply = JSON.parse(ocr.recognizeFile(image, models)) as Reply;
  if (!reply.ok) throw new Error(reply.error);
  return reply.text ?? '';
}
```

</details>

## 十一、<span id="dart">Dart / Flutter 原生端</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

在 pubspec.yaml 使用本地路径依赖 [jobs_ocr](../项目代码/Dart/pubspec.yaml)，运行 pub get。Dart 3.7+ 在工作 isolate 内加载宿主共享库，host 指向该动态库。

<details><summary>Dart / Flutter 原生端接入示例</summary>

```dart
import 'dart:ffi';
import 'package:jobs_ocr/jobs_ocr.dart';

String readText(String host, String image, String models) {
  final result = JobsOCR(DynamicLibrary.open(host)).recognizeFile(image, models);
  if (result['ok'] != true) throw StateError(result['error'].toString());
  return result['text'] as String;
}
```

</details>

## 十二、<span id="python">Python</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

Python 3.10+ 将[绑定模块](../项目代码/Python/jobs_ocr.py)所在目录加入模块搜索路径，设置 JOBS_OCR_HOST 为目标动态库绝对路径，使用同版模型。绑定内部负责释放原生结果。

<details><summary>Python接入示例</summary>

```python
import os
import sys
sys.path.insert(0, '项目代码/Python')
from jobs_ocr import JobsOCR

engine = JobsOCR(os.environ['JOBS_OCR_HOST'])
result = engine.recognize_file('项目代码/Core/tests/Fixtures/MixedScript/00-OriginalThreeLines.png',
                               '项目代码/Core/Models')
if not result['ok']:
    raise RuntimeError(result['error'])
print(result['text'])
```

</details>

<a id="🔚" href="#前言" style="font-size:17px; color:green; font-weight:bold;">我是有底线的➤点我回到首页</a>
