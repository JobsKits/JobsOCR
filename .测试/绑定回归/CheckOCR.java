import com.jobs.ocr.JobsOCR;

public final class CheckOCR {
    public static void main(String[] args) {
        String image = args[0];
        String models = args[1];
        if (!JobsOCR.recognizeFile(image + ".absent", models).contains("\"ok\":false")
                || !JobsOCR.recognizeFile(image, models).contains("跨平台")) {
            throw new AssertionError("Invalid Java host result");
        }
        try {
            JobsOCR.recognizeFile(image + "\0", models);
            throw new AssertionError("Accepted NUL in path");
        } catch (IllegalArgumentException expected) {
            JobsOCR.cancelAll();
        }
        System.out.println("JVM host passed");
    }
}
