"""Run with PYTHONPATH pointing to the Python adapter."""

import sys

from jobs_ocr import JobsOCR


def main() -> None:
    library, image, models = sys.argv[1:]
    ocr = JobsOCR(library)
    for path in (image + ".absent", image):
        result = ocr.recognize_file(path, models)
        if path == image:
            assert result["ok"] and "跨平台" in result["text"] and "Jobs OCR 2026" in result["text"]
        else:
            assert not result["ok"] and result["error"]
    assert not ocr.recognize_file(image, models, {"max_lines": 0})["ok"]
    ocr.cancel_all()
    print("Python host passed")


if __name__ == "__main__":
    main()
