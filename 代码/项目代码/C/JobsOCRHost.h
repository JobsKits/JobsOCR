#ifndef JOBS_OCR_HOST_H
#define JOBS_OCR_HOST_H

#ifdef __cplusplus
extern "C" {
#endif

/* The host links ONNX Runtime and retains it until process exit.
 * Pass UTF-8 paths. options_json may be NULL. NULL result = API v17 unavailable.
 * Otherwise check "ok" in the JSON, then release it once with jobs_ocr_host_free. */
char *jobs_ocr_host_file(const char *image, const char *models, const char *options_json);
void jobs_ocr_host_free(char *json);
void jobs_ocr_host_cancel_all(void);

#ifdef __cplusplus
}
#endif
#endif
