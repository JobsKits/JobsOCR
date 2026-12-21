#include "JobsOCR.hpp"
#include <cstring>
#include <napi/native_api.h>

static bool readPath(napi_env env, napi_value value, char (&path)[4096]) {
    size_t needed = 0, written = 0;
    return napi_get_value_string_utf8(env, value, nullptr, 0, &needed) == napi_ok &&
           needed > 0 && needed < sizeof path &&
           napi_get_value_string_utf8(env, value, path, sizeof path, &written) == napi_ok &&
           written == needed && !std::memchr(path, '\0', written);
}

static napi_value recognize(napi_env env, napi_callback_info info) {
    napi_value args[3];
    size_t count = 3;
    char image[4096], models[4096];
    if (napi_get_cb_info(env, info, &count, args, nullptr, nullptr) != napi_ok ||
        count != 2 || !readPath(env, args[0], image) || !readPath(env, args[1], models)) {
        napi_throw_type_error(env, nullptr, "Expected two UTF-8 paths of 1 to 4095 bytes without NUL");
        return nullptr;
    }
    auto json = jobs_ocr::recognizeFile(image, models);
    if (!json) {
        napi_throw_error(env, nullptr, "ONNX Runtime API v17 unavailable");
        return nullptr;
    }
    napi_value output;
    if (napi_create_string_utf8(env, json.get(), NAPI_AUTO_LENGTH, &output) != napi_ok) {
        napi_throw_error(env, nullptr, "Could not create OCR result string");
        return nullptr;
    }
    return output;
}

static napi_value cancel(napi_env env, napi_callback_info) {
    jobs_ocr_host_cancel_all();
    napi_value value;
    return napi_get_undefined(env, &value) == napi_ok ? value : nullptr;
}

static napi_value init(napi_env env, napi_value exports) {
    napi_property_descriptor methods[] = {
        {"recognizeFile", nullptr, recognize, nullptr, nullptr, nullptr, napi_default, nullptr},
        {"cancelAll", nullptr, cancel, nullptr, nullptr, nullptr, napi_default, nullptr}
    };
    return napi_define_properties(env, exports, 2, methods) == napi_ok ? exports : nullptr;
}

static napi_module module = {1, 0, nullptr, init, "jobsocr_host", nullptr, {nullptr}};
__attribute__((constructor)) static void registerModule() {
    napi_module_register(&module);
}
