import 'dart:ffi';

import 'package:jobs_ocr/jobs_ocr.dart';

void main(List<String> args) {
  final [library, image, models] = args;
  final ocr = JobsOCR(DynamicLibrary.open(library));
  final error = ocr.recognizeFile('$image.absent', models);
  final result = ocr.recognizeFile(image, models);
  if (error['ok'] != false ||
      result['ok'] != true ||
      !(result['text'] as String).contains('跨平台')) {
    throw StateError('Dart host response mismatch');
  }
  ocr.cancelAll();
  print('Dart host passed');
}
