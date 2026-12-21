// JobsOCR · Created by Jobs.
package com.jobs.ocr.example;

import com.jobs.ocr.JobsOCR;
import java.io.File;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Future;
import org.json.JSONObject;

public final class ReadText {
    private ReadText() {}

    /** Use an application-owned worker. Await the result away from the UI thread. */
    public static Future<String> submit(ExecutorService worker, File image, File models) {
        return worker.submit(() -> {
            String response = JobsOCR.recognizeFile(image.getAbsolutePath(), models.getAbsolutePath());
            JSONObject result = new JSONObject(response);
            if (!result.getBoolean("ok")) {
                throw new IllegalStateException(result.optString("error", "OCR failed"));
            }
            return result.getString("text");
        });
    }
}
