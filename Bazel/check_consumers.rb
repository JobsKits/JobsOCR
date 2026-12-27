#!/usr/bin/ruby
# A read-only comparison for AI maintenance. Consumer builds never need this checkout.
require 'fileutils'

abort 'Usage: ruby Bazel/check_consumers.rb SDK_DIRECTORY ...' if ARGV.empty?
product = File.expand_path('..', __dir__)
project = File.join(product, '代码/项目代码')
core = File.join(project, 'Core')
differences = []
entries = Dir.chdir(core) { Dir['src/**/*.rs', 'tests/**/*.rs', 'tests/layout_reference.json'] }
entries.concat(%w[Cargo.lock LICENSE])
files = entries.map { |path| [File.join(core, path), "Source/JobsOCR/#{path}"] }
files << [File.join(project, 'C/JobsOCRCore.h'), 'Source/JobsOCR/include/JobsOCRCore.h']
files << [File.join(project, 'CLI/main.rs'), 'Source/JobsOCR/src/main.rs']
files << [File.join(product, 'Bazel/OCR/ONNXRuntime.json'), 'Source/ONNXRuntime.json']
rules = %w[BUILD.bazel inputs.bzl defs.bzl build.rb install.rb].map { |name| "Bazel/OCR/#{name}" }
rules.concat(%w[.bazelversion bazelw])

ARGV.each do |path|
  sdk = File.realpath(path)
  host = sdk
  host = File.dirname(host) until File.exist?(File.join(host, '.git')) || host == File.dirname(host)
  abort "Cannot identify the consumer checkout for #{path}" if File.dirname(host) == host
  pairs = files.map { |source, relative| [source, File.join(sdk, relative)] }
  pairs.concat(rules.map { |rule| [File.join(product, rule), File.join(host, rule)] })
  pairs.each do |source, copy|
    differences << copy unless File.file?(copy) && FileUtils.compare_file(source, copy)
  end
  # Delivery layout differs. Only the model license location changes in the SDK.
  notice = File.join(sdk, 'Source/JobsOCR/NOTICE')
  sdk_notice = File.read(File.join(core, 'NOTICE')).sub('in Models/LICENSE.', 'in Resources/Models/LICENSE (or the packaged bundle).')
  differences << notice unless File.file?(notice) && File.read(notice) == sdk_notice
  manifest = File.join(sdk, 'Source/JobsOCR/Cargo.toml')
  expected = File.read(File.join(core, 'Cargo.toml'))
                 .sub('crate-type = ["rlib"]', 'crate-type = ["rlib", "staticlib", "cdylib"]')
                 .sub('path = "../CLI/main.rs"', 'path = "src/main.rs"')
  differences << manifest unless File.file?(manifest) && File.read(manifest) == expected
  extra = Dir.chdir(File.dirname(manifest)) { Dir['src/**/*.rs', 'tests/**/*.rs'] } - entries - ['src/main.rs']
  differences.concat(extra.map { |item| File.join(File.dirname(manifest), item) })
end

abort "Review both sides before merging:\n#{differences.uniq.join("\n")}" unless differences.empty?
puts "Matched #{ARGV.length} SDKs: Rust sources, contracts, C header, CLI, Cargo, ORT and shared Bazel files."
