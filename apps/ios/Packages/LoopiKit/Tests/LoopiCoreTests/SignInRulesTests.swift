import LoopiCore
import Testing

struct SignInRulesTests {
    @Test(arguments: ["maria@example.com", "m.i+loopi@mail.example.bg"])
    func takesAnEmail(_ text: String) {
        #expect(SignInRules.isEmail(text))
    }

    @Test(arguments: ["", "maria", "maria@exam", "@example.com", "a@b@c.bg", "a b@c.bg", "a@c..bg"])
    func refusesWhatIsNone(_ text: String) {
        #expect(!SignInRules.isEmail(text))
    }

    @Test func wantsEightCharactersOfAPassword() {
        #expect(!SignInRules.isPassword("1234567"))
        #expect(SignInRules.isPassword("парола12"))
        #expect(!SignInRules.isPassword("        "))
        #expect(!SignInRules.isPassword(String(repeating: "a", count: 129)))
    }

    @Test func readsACodeAsItWasPasted() {
        #expect(SignInRules.code(in: "Code: 409 217.") == "409217")
        #expect(SignInRules.code(in: "40921755") == "409217")
    }

    @Test func givesTheLetterForTheCircle() {
        #expect(rider(name: "мария").initial == "М")
        #expect(rider(name: nil).initial == "I")
        #expect(rider(name: " 🙂").initial == nil)
    }

    private func rider(name: String?) -> Rider {
        Rider(id: "1", email: "ivo@example.com", name: name, language: "en")
    }
}
