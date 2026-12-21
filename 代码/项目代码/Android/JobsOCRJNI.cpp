#include "JobsOCR.hpp"
#include <cstring>
#include <jni.h>
#include <limits>

static bool readPath(JNIEnv *env, jbyteArray bytes, char (&out)[4096]) {
    const jsize size = bytes ? env->GetArrayLength(bytes) : 0;
    if (size > 0 && size < static_cast<jsize>(sizeof out)) {
        env->GetByteArrayRegion(bytes, 0, size, reinterpret_cast<jbyte *>(out));
        if (env->ExceptionCheck()) return false;
        out[size] = '\0';
        if (!std::memchr(out, '\0', size)) return true;
    }
    jclass error = env->FindClass("java/lang/IllegalArgumentException");
    if (error) env->ThrowNew(error, "Expected a nonempty UTF-8 path, at most 4095 bytes without NUL");
    return false;
}

extern "C" JNIEXPORT jbyteArray JNICALL
Java_com_jobs_ocr_JobsOCR_recognizeUtf8(JNIEnv *env, jclass, jbyteArray image, jbyteArray models) {
    char imagePath[4096], modelPath[4096];
    if (!readPath(env, image, imagePath) || !readPath(env, models, modelPath)) return nullptr;
    auto json = jobs_ocr::recognizeFile(imagePath, modelPath);
    if (!json) return nullptr;
    const auto length = std::strlen(json.get());
    if (length > std::numeric_limits<jsize>::max()) {
        jclass error = env->FindClass("java/lang/IllegalStateException");
        if (error) env->ThrowNew(error, "OCR result exceeds JNI array limits");
        return nullptr;
    }
    const auto size = static_cast<jsize>(length);
    auto result = env->NewByteArray(size);
    if (result) env->SetByteArrayRegion(result, 0, size, reinterpret_cast<const jbyte *>(json.get()));
    return result;
}

extern "C" JNIEXPORT void JNICALL
Java_com_jobs_ocr_JobsOCR_cancelAll(JNIEnv *, jclass) {
    jobs_ocr_host_cancel_all();
}
