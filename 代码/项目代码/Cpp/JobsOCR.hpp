#pragma once
#include "JobsOCRHost.h"
#include <memory>

namespace jobs_ocr {
using Result = std::unique_ptr<char, decltype(&jobs_ocr_host_free)>;

[[nodiscard]] inline Result recognizeFile(const char *image, const char *models,
                                          const char *options = nullptr) {
    return Result(jobs_ocr_host_file(image, models, options), jobs_ocr_host_free);
}
}  // namespace jobs_ocr
