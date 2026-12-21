Pod::Spec.new do |spec|
  spec.name                  = 'JobsOCRExample'
  spec.version               = '0.1.0'
  spec.summary               = 'Swift image data recognition example for JobsRustOCR.'
  spec.homepage              = 'https://example.local/JobsOCR'
  spec.license               = { :type => 'Apache-2.0', :file => '../../../../LICENSE' }
  spec.author                = { 'Jobs' => 'lg295060456@gmail.com' }
  spec.ios.deployment_target = '15.1'
  spec.osx.deployment_target = '14.0'
  spec.swift_version         = '5.0'
  spec.static_framework      = true
  spec.source                = { :path => '.' }
  spec.source_files          = 'Core/**/*.swift'
  spec.dependency 'JobsRustOCR'
end
