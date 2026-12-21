"""Run the JobsOCR file binding against a local image and model directory."""

import argparse
import sys
from pathlib import Path

PROJECT = Path(__file__).resolve().parents[2] / "项目代码"
CORE = PROJECT / "Core"
sys.path.insert(0, str(PROJECT / "Python"))
from jobs_ocr import JobsOCR  # noqa: E402


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("library", type=Path, help="Path to the JobsOCR host library")
    parser.add_argument("--image", type=Path, default=CORE / "tests/Fixtures/MixedScript/00-OriginalThreeLines.png")
    parser.add_argument("--models", type=Path, default=CORE / "Models")
    args = parser.parse_args()
    try:
        result = JobsOCR(args.library).recognize_file(args.image, args.models)
        if result.get("ok") is not True:
            raise RuntimeError(result.get("error", "OCR failed"))
        print(result["text"])
    except (OSError, RuntimeError, ValueError, KeyError) as error:
        print(f"JobsOCR: {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
