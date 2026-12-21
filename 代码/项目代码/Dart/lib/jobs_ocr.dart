import 'dart:convert';
import 'dart:ffi';

import 'package:ffi/ffi.dart';

typedef _File = Pointer<Utf8> Function(
  Pointer<Utf8>,
  Pointer<Utf8>,
  Pointer<Utf8>,
);

/// Synchronous native binding. Invoke on a worker isolate and retain the
/// library for the process lifetime, including while cancellation is pending.
final class JobsOCR {
  JobsOCR(this._library);

  final DynamicLibrary _library;
  late final _read = _library.lookupFunction<_File, _File>(
    'jobs_ocr_host_file',
  );
  late final _free = _library
      .lookupFunction<
        Void Function(Pointer<Utf8>),
        void Function(Pointer<Utf8>)
      >('jobs_ocr_host_free');
  late final _cancel = _library
      .lookupFunction<Void Function(), void Function()>(
        'jobs_ocr_host_cancel_all',
      );

  /// Check the returned 'ok' field before reading 'text'.
  Map<String, dynamic> recognizeFile(
    String image,
    String models, {
    Map<String, Object?>? options,
  }) {
    if (image.contains('\x00') || models.contains('\x00')) {
      throw ArgumentError('Paths cannot contain NUL');
    }
    return using((arena) {
      final result = _read(
        image.toNativeUtf8(allocator: arena),
        models.toNativeUtf8(allocator: arena),
        options == null
            ? nullptr
            : jsonEncode(options).toNativeUtf8(allocator: arena),
      );
      if (result == nullptr) {
        throw StateError('ONNX Runtime API v17 unavailable');
      }
      try {
        return jsonDecode(result.toDartString()) as Map<String, dynamic>;
      } finally {
        _free(result);
      }
    });
  }

  /// Requests process-wide cancellation at the next OCR checkpoint.
  void cancelAll() => _cancel();
}
