#include "JobsOCRCore.h"
#include "JobsOCRHost.h"
#include <onnxruntime_c_api.h>

// Share one initialization across requests from all bindings of this library.
static bool installRuntime() {
    const OrtApiBase *base = OrtGetApiBase();
    const OrtApi *api = base ? base->GetApi(17) : nullptr;
    return api && jobs_ocr_install_ort_api(api) == 0;
}

char *jobs_ocr_host_file(const char *image, const char *models, const char *options) {
    static const bool ready = installRuntime();
    return ready ? jobs_ocr_recognize_file(image, models, options) : nullptr;
}

void jobs_ocr_host_free(char *json) {
    jobs_ocr_string_free(json);
}

void jobs_ocr_host_cancel_all() {
    jobs_ocr_cancel_all();
}
