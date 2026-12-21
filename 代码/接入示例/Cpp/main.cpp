// JobsOCR · Created by Jobs.
#include "JobsOCR.hpp"
#include "../C/print_text.h"

int main(int argc, char **argv) {
    if (argc != 3) {
        fputs("usage: ocr-cpp <image> <models>\n", stderr);
        return 2;
    }
    const auto result = jobs_ocr::recognizeFile(argv[1], argv[2]);
    return print_text(result.get());
}
