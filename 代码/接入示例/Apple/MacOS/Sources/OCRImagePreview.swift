//
//  OCRImagePreview.swift
//  JobsOCRDemo
//
//  Created by Jobs on 2026年11月16日，星期一.
//

import SwiftUI

struct OCRImagePreview: View {
    @ObservedObject var model: OCRDemoModel
    @ObservedObject var preferences: OCRPreferences

    var body: some View {
        GeometryReader { proxy in
            ZStack {
                Color(nsColor: .textBackgroundColor)
                if let image = model.image {
                    let size = model.imageSize.width > 0 ? model.imageSize : image.size
                    let frame = OCRPreviewGeometry.fittedImage(image: size, container: proxy.size)
                    Image(nsImage: image)
                        .resizable()
                        .frame(width: frame.width, height: frame.height)
                        .position(x: frame.midX, y: frame.midY)
                        .accessibilityLabel(preferences.text("input"))
                    if model.showBoxes {
                        ForEach(model.lines) { line in
                            let box = OCRPreviewGeometry.displayedBox(line.box, image: size, container: proxy.size)
                            Rectangle()
                                .stroke(Color.accentColor, lineWidth: model.selectedLine == line.id ? 3 : 1)
                                .background(model.selectedLine == line.id ? Color.accentColor.opacity(0.12) : Color.clear)
                                .frame(width: box.width, height: box.height)
                                .position(x: box.midX, y: box.midY)
                                .allowsHitTesting(false)
                                .accessibilityHidden(true)
                        }
                    }
                } else {
                    ContentUnavailableView {
                        Label(preferences.text("imageError"), systemImage: "photo")
                    } description: {
                        Text(preferences.text("help"))
                    } actions: {
                        Button(preferences.text("choose")) {
                            model.chooseImage()
                        }
                    }
                }
            }
            .clipShape(RoundedRectangle(cornerRadius: 12))
        }
        .accessibilityIdentifier("jobs.ocr.preview")
    }
}
