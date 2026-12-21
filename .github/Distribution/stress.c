// Exercise the public C ABI and Rust-owned JSON buffers without a model or runtime.
#include <pthread.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "JobsOCRCore.h"

enum { threads = 4, iterations = 25000 };

static void expect_error(char *json, const char *reason) {
    if (!json || !strstr(json, "\"ok\":false") || !strstr(json, reason)) {
        fputs("Unexpected OCR result\n", stderr);
        abort();
    }
    jobs_ocr_string_free(json);
}

static void *run(void *unused) {
    (void)unused;
    uint8_t pixels[16 * 16 * 4] = {0};
    for (int i = 0; i < iterations; ++i) {
        expect_error(jobs_ocr_recognize_rgba(pixels, 16, 16, 64, ".", NULL),
                     "ONNX Runtime API is not installed");
        expect_error(jobs_ocr_recognize_rgba(NULL, 1, 1, 4, ".", NULL), "Missing pixels");
    }
    return NULL;
}

int main(void) {
    if (!strstr(jobs_ocr_version(), "jobs-rust-ocr/") || jobs_ocr_install_ort_api(NULL) != -1) {
        return 1;
    }
    expect_error(jobs_ocr_recognize_file(NULL, ".", NULL), "Missing string argument");
    jobs_ocr_cancel_all();
    pthread_t workers[threads];
    for (int i = 0; i < threads; ++i) {
        if (pthread_create(&workers[i], NULL, run, NULL)) return 1;
    }
    for (int i = 0; i < threads; ++i) {
        if (pthread_join(workers[i], NULL)) return 1;
    }
    printf("C ABI passed: %d threads, %d RGBA conversions, %d null rejections, %d freed JSON buffers\n",
           threads, threads * iterations, threads * iterations, 2 * threads * iterations + 1);
    return 0;
}
