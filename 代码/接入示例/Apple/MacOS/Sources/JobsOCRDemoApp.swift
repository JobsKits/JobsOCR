//
//  JobsOCRDemoApp.swift
//  JobsOCRDemo
//
//  Created by Jobs on 2026年11月16日，星期一.
//

import SwiftUI

@main
struct JobsOCRDemoApp: App {
    @StateObject private var preferences = OCRPreferences()
    @StateObject private var model = OCRDemoModel()

    var body: some Scene {
        WindowGroup("Jobs OCR") {
            OCRDemoView(model: model, preferences: preferences)
                .preferredColorScheme(preferences.colorScheme)
                .frame(minWidth: 800, minHeight: 560)
                .task {
                    model.runAutomaticallyIfRequested()
                }
                .onDisappear {
                    model.cancel()
                }
        }
        .defaultSize(width: 1_080, height: 760)
        .commands {
            CommandGroup(after: .newItem) {
                Button(preferences.text("choose")) {
                    model.chooseImage()
                }
                .keyboardShortcut("o", modifiers: .command)
                .disabled(model.isRecognizing)
                Button(preferences.text("recognize")) {
                    model.recognize()
                }
                .keyboardShortcut("r", modifiers: .command)
                .disabled(model.isRecognizing || model.image == nil)
                Button(preferences.text("cancel")) {
                    model.cancel()
                }
                .keyboardShortcut(".", modifiers: .command)
                .disabled(!model.isRecognizing)
            }
        }
    }
}
