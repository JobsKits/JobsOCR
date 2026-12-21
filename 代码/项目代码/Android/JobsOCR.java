package com.jobs.ocr;

import java.nio.charset.StandardCharsets;

/** Blocking file API. Run on a worker and inspect "ok" in the returned JSON. */
public final class JobsOCR {
    static {
        System.loadLibrary("jobsocr_host");
    }

    private JobsOCR() {}

    public static String recognizeFile(String image, String models) {
        // JNI modified UTF-8 corrupts supplementary characters in file names and results.
        byte[] result = recognizeUtf8(image.getBytes(StandardCharsets.UTF_8),
                                      models.getBytes(StandardCharsets.UTF_8));
        if (result == null) {
            throw new IllegalStateException("ONNX Runtime API v17 unavailable");
        }
        return new String(result, StandardCharsets.UTF_8);
    }

    private static native byte[] recognizeUtf8(byte[] image, byte[] models);
    public static native void cancelAll();
}
