Pod::Spec.new do |s|
  s.name             = 'TunePlayAudio'
  s.version          = '0.1.0'
  s.summary          = 'Local pod that links the TunePlay native audio engine and JSI bindings.'
  s.description      = <<-DESC
  TunePlayAudio wraps the custom C++ pitch engine and its React Native bridge so it can
  be linked as a single static library from the app target.
  DESC
  s.homepage         = 'https://github.com/tybuell/TunePlay'
  s.license          = { :type => 'MIT' }
  s.author           = { 'TunePlay' => 'dev@tuneplay.app' }
  s.platform         = :ios, '15.1'
  s.source           = { :path => '.' }
  s.source_files     = 'TunePlayAudio/**/*.{h,mm,swift}'
  s.public_header_files = 'TunePlayAudio/**/*.{h}'
  s.requires_arc     = true
  s.swift_version    = '5.0'

  s.pod_target_xcconfig = {
    'CLANG_CXX_LANGUAGE_STANDARD' => 'c++20',
    'CLANG_CXX_LIBRARY' => 'libc++',
  }

  s.dependency 'React-Core'
end
