//
//  OCRLine.swift
//  JobsOCRDemo
//
//  Created by Jobs on 2026年11月16日，星期一.
//

import Foundation

struct OCRLine: Identifiable {
    let id: Int
    let text: String
    let box: CGRect
    let confidence: Double

    static func decode(_ result: [String: Any]) -> [OCRLine] {
        return (result["lines"] as? [[String: Any]] ?? []).enumerated().compactMap { index, row in
            guard let text = row["text"] as? String,
                  let bbox = row["bbox"] as? [NSNumber], bbox.count == 4 else {
                return nil
            }
            let values = bbox.map(\.doubleValue)
            guard values.allSatisfy(\.isFinite), values[2] >= values[0], values[3] >= values[1] else {
                return nil
            }
            return OCRLine(id: index, text: text,
                           box: CGRect(x: values[0], y: values[1],
                                       width: values[2] - values[0], height: values[3] - values[1]),
                           confidence: (row["confidence"] as? NSNumber)?.doubleValue ?? 0)
        }
    }
}
