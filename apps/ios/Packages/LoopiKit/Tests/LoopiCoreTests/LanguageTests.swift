import LoopiCore
import Testing

struct LanguageTests {
    @Test(arguments: [
        (["bg-BG", "en-US"], Language.bulgarian),
        (["fr-FR", "de_AT"], .german),
        (["uk"], .ukrainian),
        (["EN-gb"], .english),
        (["fr-FR"], .english),
        ([], .english),
    ])
    func takesTheFirstOneLoopiSpeaks(identifiers: [String], expected: Language) {
        #expect(Language(preferred: identifiers) == expected)
    }
}
