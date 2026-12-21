// JobsOCR · Created by Jobs.
package com.jobs.ocr.example

import java.io.File
import java.util.concurrent.ExecutorService
import java.util.concurrent.Future

// Kotlin and Java use the same JNI adapter and JSON handling.
fun ExecutorService.readOcrText(image: File, models: File): Future<String> =
    ReadText.submit(this, image, models)
