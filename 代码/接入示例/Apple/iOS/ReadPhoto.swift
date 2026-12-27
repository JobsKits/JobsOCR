//
//  ReadPhoto.swift
//  JobsOCR
//
//  Created by Jobs on 2026年12月21日，星期一.
//

import PhotosUI
import UniformTypeIdentifiers
#if canImport(JobsOCRExample)
import JobsOCRExample  // 文字识别接入示例
#endif

enum ReadPhoto {

    enum PhotoError: Error {

        case missingData
    }

    // 系统选图器的回调可能来自后台队列，读取失败也统一回到主队列。
    static func recognize(
        _ photo: PHPickerResult,
        completion: @escaping (Result<String, Error>) -> Void
    ) {
        photo.itemProvider.loadDataRepresentation(forTypeIdentifier: UTType.image.identifier) { data, error in
            guard let data else {
                DispatchQueue.main.async {
                    completion(.failure(error ?? PhotoError.missingData))
                }
                return
            }

            OCRExample.readText(from: data,
                                completion: completion)
        }
    }
}
