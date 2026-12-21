// JobsOCR · Created by Jobs.
// dart format off
import 'dart:ffi';
import 'dart:io';
import 'dart:isolate';
import 'package:jobs_ocr/jobs_ocr.dart';
// dart format on

Future<void> main(List<String> args) async {
  if (args.length != 3) {
    stderr.writeln(
      'usage: dart run bin/recognize.dart <host> <image> <models>',
    );
    exitCode = 2;
    return;
  }
  try {
    final text = await Isolate.run(() {
      final library = DynamicLibrary.open(File(args[0]).absolute.path);
      final result = JobsOCR(library).recognizeFile(args[1], args[2]);
      if (result['ok'] != true) {
        throw StateError(result['error']?.toString() ?? 'OCR failed');
      }
      return result['text'] as String;
    });
    stdout.writeln(text);
  } catch (error) {
    stderr.writeln('JobsOCR: $error');
    exitCode = 1;
  }
}
