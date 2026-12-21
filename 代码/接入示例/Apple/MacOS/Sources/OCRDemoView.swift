//
//  OCRDemoView.swift
//  JobsOCRDemo
//
//  Created by Jobs on 2026年11月16日，星期一.
//

import SwiftUI

struct OCRDemoView: View {
    @ObservedObject var model: OCRDemoModel
    @ObservedObject var preferences: OCRPreferences
    @State private var resultMode = "text"

    var body: some View {
        VStack(spacing: 0) {
            header
            Divider()
            HSplitView {
                imagePanel
                resultPanel
            }
            .padding(20)
            Divider()
            statusBar
        }
        .background(Color(nsColor: .windowBackgroundColor))
        .toolbar {
            ToolbarItemGroup {
                Button {
                    model.chooseImage()
                } label: {
                    Label(preferences.text("choose"), systemImage: "folder")
                }
                .disabled(model.isRecognizing)
                .accessibilityIdentifier("jobs.ocr.open")
                Button(preferences.text("sample")) {
                    model.useSample()
                }
                .disabled(model.isRecognizing)
                .accessibilityIdentifier("jobs.ocr.sample")
                Divider()
                if model.isRecognizing {
                    Button(preferences.text("cancel")) {
                        model.cancel()
                    }
                    .accessibilityIdentifier("jobs.ocr.cancel")
                } else {
                    Button(preferences.text("recognize")) {
                        model.recognize()
                    }
                    .buttonStyle(.borderedProminent)
                    .disabled(model.image == nil)
                    .accessibilityIdentifier("jobs.ocr.recognize")
                }
            }
        }
    }

    private var header: some View {
        HStack(alignment: .center, spacing: 20) {
            VStack(alignment: .leading, spacing: 6) {
                Text("Jobs OCR")
                    .font(.title2.weight(.semibold))
                Text(preferences.text("subtitle"))
                    .font(.subheadline)
                    .foregroundStyle(Color.primary.opacity(0.74))
            }
            Spacer(minLength: 12)
            Picker(preferences.text("language"), selection: $preferences.language) {
                ForEach(OCRPreferences.languages, id: \.0) { item in
                    Text(item.1).tag(item.0)
                }
            }
            .frame(maxWidth: 210)
            .accessibilityIdentifier("jobs.ocr.language")
            Picker(preferences.text("theme"), selection: $preferences.theme) {
                Text(preferences.text("system")).tag("system")
                Text(preferences.text("light")).tag("light")
                Text(preferences.text("dark")).tag("dark")
            }
            .frame(maxWidth: 190)
            .accessibilityIdentifier("jobs.ocr.theme")
        }
        .padding(20)
    }

    private var imagePanel: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Text(preferences.text("input"))
                    .font(.headline)
                Spacer()
                Toggle(preferences.text("boxes"), isOn: $model.showBoxes)
                    .toggleStyle(.checkbox)
                    .accessibilityIdentifier("jobs.ocr.boxes")
            }
            OCRImagePreview(model: model, preferences: preferences)
            Text(model.imageName == "sample" ? preferences.text("sample") : model.imageName)
                .font(.caption)
                .foregroundStyle(Color.primary.opacity(0.74))
                .lineLimit(1)
                .truncationMode(.middle)
                .help(model.imageName)
            Text(preferences.text("help"))
                .font(.caption)
                .foregroundStyle(Color.primary.opacity(0.74))
                .fixedSize(horizontal: false, vertical: true)
        }
        .frame(minWidth: 320, maxWidth: .infinity, maxHeight: .infinity)
        .padding(.trailing, 16)
    }

    private var resultPanel: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack(spacing: 12) {
                Picker(preferences.text("result"), selection: $resultMode) {
                    Text(preferences.text("text")).tag("text")
                    Text(preferences.text("lines")).tag("lines")
                }
                .pickerStyle(.segmented)
                .frame(maxWidth: 270)
                Button {
                    model.copyText()
                } label: {
                    Label(preferences.text("copy"), systemImage: "doc.on.doc")
                }
                .disabled(model.text.isEmpty)
                .keyboardShortcut("c", modifiers: [.command, .shift])
                .accessibilityIdentifier("jobs.ocr.copy")
            }
            Group {
                if model.isRecognizing {
                    VStack(spacing: 16) {
                        ProgressView()
                        Text(preferences.text("working"))
                        Button(preferences.text("cancel")) {
                            model.cancel()
                        }
                    }
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
                } else if model.text.isEmpty || (resultMode == "lines" && model.lines.isEmpty) {
                    ContentUnavailableView {
                        Label(preferences.text(model.statusKey == "failed" ? "failed" : "empty"),
                              systemImage: model.statusKey == "failed" ? "exclamationmark.triangle" : "doc.text.viewfinder")
                    } description: {
                        Text(model.diagnostic.isEmpty ? preferences.text("help") : model.diagnostic)
                            .textSelection(.enabled)
                    } actions: {
                        Button(preferences.text("retry")) {
                            model.recognize()
                        }
                        .disabled(model.image == nil)
                    }
                    .accessibilityIdentifier("jobs.ocr.empty")
                } else if resultMode == "text" {
                    ScrollView {
                        Text(model.text)
                            .font(.body)
                            .textSelection(.enabled)
                            .frame(maxWidth: .infinity, alignment: .topLeading)
                            .padding(16)
                    }
                    .accessibilityIdentifier("jobs.ocr.result")
                } else {
                    List(model.lines) { line in
                        Button {
                            model.selectedLine = model.selectedLine == line.id ? nil : line.id
                        } label: {
                            VStack(alignment: .leading, spacing: 6) {
                                Text(line.text)
                                    .foregroundStyle(Color.primary)
                                    .frame(maxWidth: .infinity, alignment: .leading)
                                Text(String(format: "#%d · %.1f%% · %.0f, %.0f, %.0f, %.0f",
                                            line.id + 1, line.confidence * 100,
                                            line.box.minX, line.box.minY, line.box.maxX, line.box.maxY))
                                    .font(.caption.monospacedDigit())
                                    .foregroundStyle(Color.primary.opacity(0.74))
                            }
                            .padding(.vertical, 6)
                        }
                        .buttonStyle(.plain)
                        .listRowBackground(model.selectedLine == line.id ? Color.accentColor.opacity(0.12) : Color.clear)
                    }
                    .accessibilityIdentifier("jobs.ocr.lines")
                }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(Color(nsColor: .textBackgroundColor))
            .clipShape(RoundedRectangle(cornerRadius: 12))
        }
        .frame(minWidth: 320, maxWidth: .infinity, maxHeight: .infinity)
        .padding(.leading, 16)
    }

    private var statusBar: some View {
        HStack(spacing: 12) {
            Label(preferences.text("localOnly"), systemImage: "lock.shield")
            Divider().frame(height: 14)
            Text(preferences.text(model.statusKey))
                .accessibilityIdentifier("jobs.ocr.status")
            if let elapsed = model.elapsed {
                Text(String(format: "%.0f ms · %d", elapsed, model.lines.count))
                    .monospacedDigit()
            }
            Spacer()
            Text("Rust · " + model.coreVersion)
                .help("jobs-rust-ocr/indra")
        }
        .font(.caption)
        .foregroundStyle(Color.primary.opacity(0.74))
        .padding(.horizontal, 20)
        .padding(.vertical, 12)
    }
}
