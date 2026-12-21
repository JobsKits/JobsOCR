#ifndef JOBS_OCR_EXAMPLE_PRINT_TEXT_H
#define JOBS_OCR_EXAMPLE_PRINT_TEXT_H

#include <json-c/json.h>
#include <stdio.h>

// Both examples borrow the UTF-8 response. Its original owner frees it.
static int print_text(const char *response) {
    if (!response) {
        fputs("ONNX Runtime API v17 unavailable\n", stderr);
        return 1;
    }
    struct json_object *root = json_tokener_parse(response);
    struct json_object *ok = NULL, *text = NULL;
    int status = 1;
    if (root && json_object_object_get_ex(root, "ok", &ok)
        && json_object_is_type(ok, json_type_boolean) && json_object_get_boolean(ok)
        && json_object_object_get_ex(root, "text", &text) && json_object_is_type(text, json_type_string)) {
        puts(json_object_get_string(text));
        status = 0;
    } else {
        fputs("OCR failed or returned invalid JSON\n", stderr);
    }
    if (root) json_object_put(root);
    return status;
}
#endif
