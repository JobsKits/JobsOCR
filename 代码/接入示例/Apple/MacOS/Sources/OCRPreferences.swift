//
//  OCRPreferences.swift
//  JobsOCRDemo
//
//  Created by Jobs on 2026年11月16日，星期一.
//

import SwiftUI
import Combine

@MainActor
final class OCRPreferences: ObservableObject {
    static let languages = [
        ("zh-Hans", "简体中文"), ("zh-Hant", "繁體中文"), ("bo", "བོད་ཡིག"),
        ("en", "English"), ("ja", "日本語"), ("fr", "Français"),
        ("es", "Español"), ("de", "Deutsch"), ("ru", "Русский"), ("ko", "한국어")
    ]
    private let defaults: UserDefaults
    private let translations: [String: [String: String]]

    @Published var language: String {
        didSet {
            defaults.set(language, forKey: "JobsOCRDemo.language")
        }
    }
    @Published var theme: String {
        didSet {
            defaults.set(theme, forKey: "JobsOCRDemo.theme")
        }
    }

    init(defaults: UserDefaults = .standard, translationsURL: URL? = Bundle.main.url(forResource: "Translations", withExtension: "json")) {
        self.defaults = defaults
        let saved = defaults.string(forKey: "JobsOCRDemo.language") ?? "zh-Hans"
        language = Self.languages.contains(where: { $0.0 == saved }) ? saved : "zh-Hans"
        let appearance = defaults.string(forKey: "JobsOCRDemo.theme") ?? "system"
        theme = ["system", "light", "dark"].contains(appearance) ? appearance : "system"
        if let translationsURL, let data = try? Data(contentsOf: translationsURL),
           let decoded = try? JSONDecoder().decode([String: [String: String]].self, from: data) {
            translations = decoded
        } else {
            translations = [:]
        }
    }

    var colorScheme: ColorScheme? {
        switch theme {
        case "light": return .light
        case "dark": return .dark
        default: return nil
        }
    }

    func text(_ key: String) -> String {
        return translations[language]?[key] ?? translations["en"]?[key] ?? key
    }
}
