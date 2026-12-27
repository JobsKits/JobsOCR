//
//  OCRExample.swift
//  JobsOCRExample
//
//  Created by Jobs on 2026年12月21日，星期一.
//

import Foundation
#if canImport(JobsRustOCR)
import JobsRustOCR  // 文字识别桥接
#endif

public enum OCRExample {

    public enum RecognitionError: Error {

        case missingText
    }

    // iOS 和 macOS 复用同一桥。桥负责解码和后台推理，完成回调在主队列执行。
    public static func readText(
        from data: Data,
        completion: @escaping (Result<String, Error>) -> Void
    ) {
        JobsRustOCR.recognize(data: data) { result, error in
            if let error {
                completion(.failure(error))
                return
            }

            guard let result,
                  result["ok"] as? Bool == true,
                  let text = result["text"] as? String else {
                completion(.failure(RecognitionError.missingText))
                return
            }

            completion(.success(text))
        }
    }
}
