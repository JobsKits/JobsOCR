//
//  ContractTests.swift
//  JobsOCRDemo
//
//  Created by Jobs on 2026年11月16日，星期一.
//

import Foundation

@main
struct ContractTests {
    @MainActor
    static func main() throws {
        guard CommandLine.arguments.count == 2 else {
            fatalError("Pass the Translations.json path.")
        }
        let translationsURL = URL(fileURLWithPath: CommandLine.arguments[1])
        let data = try Data(contentsOf: translationsURL)
        let translations = try JSONSerialization.jsonObject(with: data) as! [String: [String: String]]
        let expected = Set(OCRPreferences.languages.map(\.0))
        precondition(Set(translations.keys) == expected)
        let englishKeys = Set(translations["en"]!.keys)
        precondition(englishKeys.count == 28)
        for dictionary in translations.values {
            precondition(Set(dictionary.keys) == englishKeys)
            precondition(dictionary.values.allSatisfy { !$0.isEmpty })
        }

        let suite = "JobsOCRDemo.Tests." + UUID().uuidString
        let defaults = UserDefaults(suiteName: suite)!
        defer {
            defaults.removePersistentDomain(forName: suite)
        }
        let preferences = OCRPreferences(defaults: defaults, translationsURL: translationsURL)
        precondition(preferences.language == "zh-Hans")
        precondition(preferences.theme == "system")
        for (language, _) in OCRPreferences.languages {
            preferences.language = language
            precondition(!preferences.text("recognize").isEmpty)
        }
        preferences.language = "de"
        preferences.theme = "dark"
        let restored = OCRPreferences(defaults: defaults, translationsURL: translationsURL)
        precondition(restored.language == "de" && restored.theme == "dark")
        precondition(restored.colorScheme == .dark)
        restored.theme = "light"
        precondition(restored.colorScheme == .light)
        restored.theme = "system"
        precondition(restored.colorScheme == nil)

        let fitted = OCRPreviewGeometry.fittedImage(image: CGSize(width: 1_000, height: 500),
                                                    container: CGSize(width: 600, height: 600))
        precondition(fitted == CGRect(x: 0, y: 150, width: 600, height: 300))
        let displayed = OCRPreviewGeometry.displayedBox(CGRect(x: 100, y: 50, width: 200, height: 100),
                                                        image: CGSize(width: 1_000, height: 500),
                                                        container: CGSize(width: 600, height: 600))
        precondition(displayed == CGRect(x: 60, y: 180, width: 120, height: 60))
        precondition(OCRPreviewGeometry.fittedImage(image: .zero, container: .zero) == .zero)

        let fixture = """
        {"lines":[
          {"text":"Jobs OCR","bbox":[10,20,100,40],"confidence":0.98},
          {"text":"invalid","bbox":[100,20,10,40],"confidence":0.5},
          {"text":"missing box","confidence":0.5}
        ]}
        """
        let result = try JSONSerialization.jsonObject(with: Data(fixture.utf8)) as! [String: Any]
        let lines = OCRLine.decode(result)
        precondition(lines.count == 1 && lines[0].text == "Jobs OCR")
        precondition(lines[0].box == CGRect(x: 10, y: 20, width: 90, height: 20))
        print("PASS: 10-language coverage; saved theme/language; aspect-fit boxes; malformed-line filtering")
    }
}
