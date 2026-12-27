# Probe the finished Apple libraries. Linking catches missing ORT objects and wrong platforms.
require 'digest'
require 'tmpdir'

products = File.realpath(ARGV.fetch(0))
framework = 'JobsOCRCore.xcframework'
receipt = File.readlines(File.join(products, 'JobsOCRCore-build.sha256'), chomp: true)
abort 'Missing OCR input digest' unless receipt.shift&.match?(/\A[0-9a-f]{64}\z/)
files = Dir.chdir(products) do
  Dir.glob("#{framework}/**/*").select { |name| File.file?(name) }.map do |name|
    "#{Digest::SHA256.file(name).hexdigest}  #{name}"
  end
end
abort 'XCFramework receipt mismatch' unless receipt.sort == files.sort
abort 'Missing Info.plist' unless File.file?(File.join(products, framework, 'Info.plist'))

Dir.mktmpdir('jobs-ocr-links-') do |tmp|
  source = File.join(tmp, 'probe.c')
  File.write(source, <<~C)
    #include <JobsOCRCore.h>
    #include <onnxruntime_c_api.h>
    int main(void) {
        const OrtApi *api = OrtGetApiBase()->GetApi(17);
        return jobs_ocr_install_ort_api(api) || !jobs_ocr_version();
    }
  C
  targets = {
    'arm64-apple-ios15.1' => ['iphoneos', 'ios-arm64'],
    'arm64-apple-ios15.1-simulator' => ['iphonesimulator', 'ios-arm64_x86_64-simulator'],
    'x86_64-apple-ios15.1-simulator' => ['iphonesimulator', 'ios-arm64_x86_64-simulator']
  }
  targets.each do |triple, (sdk, slice)|
    folder = File.join(products, framework, slice)
    binary = File.join(tmp, triple)
    abort "Could not link #{triple}" unless system(
      'xcrun', '--sdk', sdk, 'clang', '-target', triple, '-I', File.join(folder, 'Headers'),
      source, File.join(folder, 'libJobsOCRCore.a'), '-lc++', '-framework', 'Foundation',
      '-weak_framework', 'CoreML', '-framework', 'Accelerate', '-o', binary
    )
    symbols = IO.popen(['xcrun', 'nm', '-gU', binary], &:read).lines.map { |line| line.split.last }
    abort "Could not inspect #{triple}" unless $?.success?
    expected = %w[_jobs_ocr_install_ort_api _jobs_ocr_version _jobs_ocr_cancel_all
                  _jobs_ocr_recognize_rgba _jobs_ocr_recognize_file _jobs_ocr_string_free _OrtGetApiBase]
    missing = expected - symbols
    abort "#{triple} is missing #{missing.join(', ')}" unless missing.empty?
    puts "#{triple}: linked the six JobsOCR exports and OrtGetApiBase"
  end
end
