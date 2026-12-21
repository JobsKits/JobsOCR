Pod::Spec.new do |spec|
  spec.name                  = 'JobsRustOCR'
  spec.version               = '0.1.0'
  spec.summary               = 'Apple image bridge for the JobsOCR Rust core.'
  spec.homepage              = 'https://example.local/JobsOCR'
  spec.license               = { :type => 'Apache-2.0', :file => '../../LICENSE' }
  spec.author                = { 'Jobs' => 'lg295060456@gmail.com' }
  spec.ios.deployment_target = '15.1'
  spec.osx.deployment_target = '14.0'
  spec.requires_arc          = true
  spec.static_framework      = true
  spec.source                = { :path => '.' }

  spec.source_files         = ['Apple/Core/JobsRustOCR/*.{h,mm}', 'Apple/Support/JobsRustOCRPrivate/*.h', 'C/JobsOCRCore.h']
  spec.public_header_files  = 'Apple/Core/JobsRustOCR/JobsRustOCR.h'
  spec.private_header_files = ['Apple/Support/JobsRustOCRPrivate/*.h', 'C/JobsOCRCore.h']
  spec.header_dir           = 'JobsRustOCR'
  spec.resource_bundles     = {
    'JobsRustOCRResources' => [
      'Core/Models',
      'Apple/Resource/JobsRustOCRResources.bundle/sample.png',
      'Apple/Resource/JobsRustOCRResources.bundle/SAMPLE-SOURCE.txt'
    ]
  }

  spec.frameworks      = ['Foundation', 'ImageIO', 'CoreGraphics']
  spec.ios.frameworks  = ['UIKit']
  spec.osx.frameworks  = ['AppKit']
  spec.weak_frameworks = ['CoreML']
  spec.libraries       = ['c++', 'jobs_ocr']
  spec.dependency 'onnxruntime-c'

  spec.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'CLANG_CXX_LANGUAGE_STANDARD' => 'c++17',
    'HEADER_SEARCH_PATHS' => '$(inherited) "$(PODS_TARGET_SRCROOT)/C" "$(PODS_TARGET_SRCROOT)/Apple/Support/JobsRustOCRPrivate" "$(PODS_ROOT)/Headers/Public/onnxruntime-c"'
  }
end
