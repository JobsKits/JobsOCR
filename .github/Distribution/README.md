# JobsOCR · 原生工具构建与发布

![Jobs出品，必属精品](https://picsum.photos/1500/400)

<!-- jobs-toc:start -->
<!-- jobs-toc:source {"v":2,"token":"[toc]"} -->
<details>
<summary>📚 目录（点击展开 / 收起）</summary>

- [🔥 前言](#%E5%89%8D%E8%A8%80)
- [一、选择下载包](#packages)
- [二、从源码构建](#build)
- [三、发布条件](#release)

</details>
<!-- jobs-toc:end -->

---

## 🔥 <span id="前言">前言</span>

> 当前总行数：23（有效行，不计空行、以 # 开头的行和代码围栏行，代码正文计入）

使用 [JobsOCR 源码](../../代码/项目代码/Core/README.md)构建命令行程序和 C 静态库。按机器架构选择[制品清单](./assets.json)中的压缩包，先比对同版本的 `SHA256SUMS`，再解压到新目录。

## 一、<span id="packages">选择下载包</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

| 文件 | 构建环境 | 内容 |
| --- | --- | --- |
| `JobsOCR-macOS-arm64.tar.gz` | macOS ARM64 | 原生 CLI、静态库、C 头文件、依赖清单和许可 |
| `JobsOCR-Linux-x86_64.tar.gz` | Ubuntu 24.04 x86_64 | 相同接口的 Linux 原生包。目标环境需提供兼容的系统库 |

两个包都提供 `bin/jobs-ocr`、`lib/libJobsOCRCore.a`、`include/JobsOCRCore.h`。请保留随附的 `LICENSE`、`NOTICE` 和 `ThirdParty`。包内无模型权重、语言模型数据、测试图片和 ONNX Runtime。命令行工具只处理本地文件，推理前须自行准备可信的同架构运行时和相匹配的模型目录。来源与使用条款见[核心说明](../../代码/项目代码/Core/README.md)。

在解压目录运行以下命令。前三个变量分别指向 ONNX Runtime 动态库、模型目录和本地图片。省略最后的文件名时将 JSON 输出到终端。

```sh
./bin/jobs-ocr "$JOBS_OCR_RUNTIME" "$JOBS_OCR_MODELS" "$IMAGE" result.json
```

C 宿主按[公开头文件](../../代码/项目代码/C/JobsOCRCore.h)接入。调用识别前安装运行时 `GetApi(17)` 函数表，进程退出前保持运行时已加载。每个返回的 JSON 字符串只调用一次 `jobs_ocr_string_free`。

## 二、<span id="build">从源码构建</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

从独立 JobsOCR 根目录执行。需要 [**Node.js**](https://nodejs.org/) 24、[**Rust**](https://www.rust-lang.org/) 1.95.0、系统 C 编译器、pthread 和 tar。首次获取锁定依赖需联网。若标准库版权文件缺失，使用 `rustup component add rust-docs` 补齐。每次指定新的输出目录。

```sh
node --test .github/Distribution/release.test.mjs
node .github/Distribution/build.mjs "发布包/本机验证-$(date +%Y%m%d-%H%M%S)"
```

[构建脚本](./build.mjs)在临时目录从 Core、同级 CLI 与 C 目录的显式清单编译，校验锁文件、依赖许可和编译路径。打包后解压比对每个文件，再用解压的 CLI 核对用法错误，并用解压的静态库和头文件编译[四线程测试](./stress.c)。测试完成后才写入目标目录。

- **默认验证**　30 项 Rust 回归。C 接口并发执行 10 万次 RGBA 输入转换，检查缺少推理运行时的错误响应，同时拒绝 10 万次空指针输入。再加单次文件参数校验，共显式释放 200001 个 JSON 字符串。计数只覆盖接口行为，不能据此估算整页推理速度。
- **可选推理**　在本地设置 `JOBS_OCR_RUNTIME` 为可信动态库的绝对路径。模型默认使用核心目录下的 `Models`，也可显式设置 `JOBS_OCR_MODELS`。脚本检查 8 张样图的摘要，并用解压后的 CLI 验证中英文与数字等片段。缺少运行时时明确跳过推理，显式指定后任何一项失败都会阻止出包。

## 三、<span id="release">发布条件</span> <a href="#前言" style="font-size:17px; color:green;"><b>🔼</b></a> <a href="#🔚" style="font-size:17px; color:green;"><b>🔽</b></a>

[持续集成](../workflows/CI.yml)在分支推送、拉取请求和手动触发时使用只读权限。两个桌面构建任务默认不读取模型、不安装推理运行时。独立的 [iOS 构建](../../README.md#bazel-ios)使用 [**Bazel**](https://bazel.build/) 和校验过的 ORT，执行[三架构链接检查](./verify-ios.rb)，不将移动端库加入发布包。

独立 JobsOCR 仓库推送版本标签或对同一提交的已有版本标签手动运行[发布流程](../workflows/Release.yml)，桌面验收和 iOS 检查均通过后才进入[附件核对](./release.mjs)。名称、完整性和摘要检查通过后创建发布草稿，公开前再次复核。

本机验收覆盖 macOS ARM64 的压缩包、接口压测和实际混排识别。Linux x86_64 已做 Rust 目标检查，原生链接、运行及完整双包发布仍需对应的托管任务验收。

<a id="🔚" href="#前言" style="font-size:17px; color:green; font-weight:bold;">我是有底线的➤点我回到首页</a>
