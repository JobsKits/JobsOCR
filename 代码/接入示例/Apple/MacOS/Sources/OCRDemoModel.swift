//
//  OCRDemoModel.swift
//  JobsOCRDemo
//
//  Created by Jobs on 2026年11月16日，星期一.
//

import AppKit
import Combine
import UniformTypeIdentifiers

@MainActor
final class OCRDemoModel: ObservableObject {
    @Published private(set) var image: NSImage? = JobsRustOCR.sampleImage()
    @Published private(set) var imageName = "sample"
    @Published private(set) var text = ""
    @Published private(set) var lines: [OCRLine] = []
    @Published private(set) var imageSize = CGSize.zero
    @Published private(set) var isRecognizing = false
    @Published private(set) var statusKey = "ready"
    @Published private(set) var diagnostic = ""
    @Published private(set) var elapsed: Double?
    @Published var selectedLine: Int?
    @Published var showBoxes = true
    private var requestID = UUID()
    private var hasRunAutomatically = false
    private lazy var openPanel = NSOpenPanel.makeOCRImagePanel()

    var coreVersion: String {
        return JobsRustOCR.coreVersion()
    }

    func useSample() {
        guard !isRecognizing else {
            return
        }
        select(JobsRustOCR.sampleImage(), name: "sample")
    }

    func chooseImage() {
        guard !isRecognizing else {
            return
        }
        openPanel.begin { [weak self] response in
            guard response == .OK, let self, let url = self.openPanel.url else {
                return
            }
            self.load(url)
        }
    }

    func load(_ url: URL) {
        guard !isRecognizing else {
            return
        }
        do {
            let data = try Data(contentsOf: url, options: .mappedIfSafe)
            guard let decoded = JobsRustOCR.image(from: data) else {
                statusKey = "imageError"
                diagnostic = url.lastPathComponent
                return
            }
            select(decoded, name: url.lastPathComponent)
        } catch {
            statusKey = "imageError"
            diagnostic = error.localizedDescription
        }
    }

    func recognize() {
        guard !isRecognizing else {
            return
        }
        guard let image else {
            statusKey = "imageError"
            writeOutput(["ok": false, "error": "No input image is available."])
            return
        }
        requestID = UUID()
        let currentID = requestID
        isRecognizing = true
        statusKey = "working"
        diagnostic = ""
        text = ""
        lines = []
        selectedLine = nil
        elapsed = nil
        JobsRustOCR.recognize(image: image) { [weak self] result, error in
            MainActor.assumeIsolated {
                guard let self, self.requestID == currentID else {
                    return
                }
                self.isRecognizing = false
                if let error {
                    self.statusKey = "failed"
                    self.diagnostic = error.localizedDescription
                    self.writeOutput(["ok": false, "error": error.localizedDescription])
                    return
                }
                guard let result else {
                    self.statusKey = "failed"
                    self.writeOutput(["ok": false, "error": "The OCR core returned no result."])
                    return
                }
                self.text = result["text"] as? String ?? ""
                self.lines = OCRLine.decode(result)
                self.imageSize = CGSize(width: (result["width"] as? NSNumber)?.doubleValue ?? 0,
                                        height: (result["height"] as? NSNumber)?.doubleValue ?? 0)
                self.elapsed = (result["elapsed_ms"] as? NSNumber)?.doubleValue
                self.statusKey = self.text.isEmpty ? "noText" : "complete"
                self.writeOutput(result)
            }
        }
    }

    func cancel() {
        guard isRecognizing else {
            return
        }
        requestID = UUID()
        JobsRustOCR.cancel()
        isRecognizing = false
        statusKey = "cancelled"
        writeOutput(["ok": false, "cancelled": true])
    }

    func copyText() {
        guard !text.isEmpty else {
            return
        }
        NSPasteboard.general.clearContents()
        NSPasteboard.general.setString(text, forType: .string)
    }

    func runAutomaticallyIfRequested() {
        guard !hasRunAutomatically, CommandLine.arguments.contains("--jobs-ocr-auto") else {
            return
        }
        hasRunAutomatically = true
        useSample()
        recognize()
    }

    private func select(_ next: NSImage?, name: String) {
        image = next
        imageName = name
        text = ""
        lines = []
        selectedLine = nil
        imageSize = next?.size ?? .zero
        diagnostic = ""
        elapsed = nil
        statusKey = next == nil ? "imageError" : "ready"
    }

    private func writeOutput(_ result: [String: Any]) {
        let arguments = CommandLine.arguments
        guard let index = arguments.firstIndex(of: "--jobs-ocr-output"),
              arguments.indices.contains(index + 1), !arguments[index + 1].hasPrefix("--") else {
            return
        }
        do {
            let path = URL(fileURLWithPath: arguments[index + 1])
            let data = try JSONSerialization.data(withJSONObject: result, options: [.prettyPrinted, .sortedKeys])
            try FileManager.default.createDirectory(at: path.deletingLastPathComponent(), withIntermediateDirectories: true)
            try data.write(to: path, options: .atomic)
        } catch {
            diagnostic = error.localizedDescription
            statusKey = "outputError"
        }
    }
}

private extension NSOpenPanel {
    static func makeOCRImagePanel() -> NSOpenPanel {
        let panel = NSOpenPanel()
        panel.canChooseFiles = true
        panel.canChooseDirectories = false
        panel.allowsMultipleSelection = false
        panel.allowedContentTypes = [.png, .jpeg, .tiff, .bmp, .webP, .heic]
        return panel
    }
}
