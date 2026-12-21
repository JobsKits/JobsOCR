//
//  GenerateTextFixture.swift
//  JobsOCRFixtureTests
//
//  Created by Jobs on 2026年11月16日，星期一.
//

import AppKit

@main
struct GenerateTextFixture {
    static func main() throws {
        guard CommandLine.arguments.count == 2 else {
            throw NSError(domain: "JobsOCRFixture", code: 1, userInfo: [
                NSLocalizedDescriptionKey: "Supply an explicit output directory."
            ])
        }
        let directory = URL(fileURLWithPath: CommandLine.arguments[1], isDirectory: true)
        try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
        let lines = [
            "离线文字识别 Rust 核心",
            "跨平台：iOS Android HarmonyOS",
            "Jobs OCR 2026"
        ]
        guard let bitmap = NSBitmapImageRep(
            bitmapDataPlanes: nil,
            pixelsWide: 1600,
            pixelsHigh: 500,
            bitsPerSample: 8,
            samplesPerPixel: 4,
            hasAlpha: true,
            isPlanar: false,
            colorSpaceName: .deviceRGB,
            bytesPerRow: 0,
            bitsPerPixel: 0
        ), let context = NSGraphicsContext(bitmapImageRep: bitmap) else {
            throw NSError(domain: "JobsOCRFixture", code: 2)
        }
        NSGraphicsContext.saveGraphicsState()
        NSGraphicsContext.current = context
        NSColor.white.setFill()
        NSRect(x: 0, y: 0, width: 1600, height: 500).fill()
        let attributes: [NSAttributedString.Key: Any] = [
            .font: NSFont.systemFont(ofSize: 48),
            .foregroundColor: NSColor.black
        ]
        for (index, line) in lines.enumerated() {
            (line as NSString).draw(
                at: NSPoint(x: 60, y: 380 - index * 145),
                withAttributes: attributes
            )
        }
        NSGraphicsContext.restoreGraphicsState()
        guard let png = bitmap.representation(using: .png, properties: [:]) else {
            throw NSError(domain: "JobsOCRFixture", code: 3)
        }
        try png.write(to: directory.appendingPathComponent("chinese-english.png"))
        let expected = try JSONSerialization.data(withJSONObject: [
            "kind": "synthetic text fixture; not a scanned document benchmark",
            "width": 1600,
            "height": 500,
            "lines": lines
        ], options: [.prettyPrinted, .sortedKeys])
        try expected.write(to: directory.appendingPathComponent("expected.json"))
    }
}
