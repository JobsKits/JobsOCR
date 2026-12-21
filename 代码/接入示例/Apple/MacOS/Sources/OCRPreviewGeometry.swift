//
//  OCRPreviewGeometry.swift
//  JobsOCRDemo
//
//  Created by Jobs on 2026年11月16日，星期一.
//

import Foundation

enum OCRPreviewGeometry {
    static func fittedImage(image: CGSize, container: CGSize) -> CGRect {
        guard image.width > 0, image.height > 0, container.width > 0, container.height > 0 else {
            return .zero
        }
        let scale = min(container.width / image.width, container.height / image.height)
        let size = CGSize(width: image.width * scale, height: image.height * scale)
        return CGRect(x: (container.width - size.width) / 2,
                      y: (container.height - size.height) / 2,
                      width: size.width, height: size.height)
    }

    static func displayedBox(_ box: CGRect, image: CGSize, container: CGSize) -> CGRect {
        let fitted = fittedImage(image: image, container: container)
        guard fitted.width > 0 else {
            return .zero
        }
        let scale = fitted.width / image.width
        let clipped = box.intersection(CGRect(origin: .zero, size: image))
        guard !clipped.isNull else {
            return .zero
        }
        return CGRect(x: fitted.minX + clipped.minX * scale,
                      y: fitted.minY + clipped.minY * scale,
                      width: clipped.width * scale, height: clipped.height * scale)
    }
}
