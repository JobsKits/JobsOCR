"""Blocking UTF-8 file API for the JobsOCR host library."""

import ctypes
import json
from pathlib import Path


class JobsOCR:
    """Keep the trusted host library loaded until process exit."""

    def __init__(self, library: str | Path) -> None:
        self._library = ctypes.CDLL(str(Path(library).resolve(strict=True)))
        self._read = self._library.jobs_ocr_host_file
        self._read.argtypes = [ctypes.c_char_p] * 3
        # Keep Rust's address until the finally block has returned it to Rust.
        self._read.restype = ctypes.c_void_p
        self._free = self._library.jobs_ocr_host_free
        self._free.argtypes = [ctypes.c_void_p]
        self._free.restype = None
        self._cancel = self._library.jobs_ocr_host_cancel_all
        self._cancel.argtypes = []
        self._cancel.restype = None

    def recognize_file(self, image: str | Path, models: str | Path,
                       options: dict | None = None) -> dict:
        """Return the complete response. Check 'ok' before accessing 'text'."""
        args = [str(Path(path).resolve()).encode("utf-8") for path in (image, models)]
        config = json.dumps(options, allow_nan=False).encode() if options is not None else None
        result = self._read(*args, config)
        if not result:
            raise RuntimeError("ONNX Runtime API v17 unavailable")
        try:
            return json.loads(ctypes.string_at(result))
        finally:
            self._free(result)

    def cancel_all(self) -> None:
        """Request cancellation of the process-wide active operation."""
        self._cancel()
