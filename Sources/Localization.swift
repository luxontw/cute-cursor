import Foundation

/// The text for a key in Localizable.strings, with any arguments filled in. macOS picks the first of
/// the user's preferred languages that Resources/Localization has, and English when none matches.
/// Always pass the key as a literal: scripts/make-bundle.sh checks that every language has it.
func localized(_ key: String, _ arguments: CVarArg...) -> String {
    let format = Bundle.main.localizedString(forKey: key, value: nil, table: nil)
    return arguments.isEmpty ? format : String(format: format, arguments: arguments)
}
