/// Licence files break their lines for a wide screen, which a phone breaks once more.
public enum LicenceText {
    /// The same words with every paragraph on one line, and without the lines drawn with signs.
    public static func reflowed(_ text: String) -> String {
        var paragraphs: [String] = []
        var isOpen = false
        for line in text.split(separator: "\n", omittingEmptySubsequences: false) {
            let words = line.split(whereSeparator: \.isWhitespace).joined(separator: " ")
            if words.isEmpty || words.allSatisfy({ "-=*".contains($0) }) {
                isOpen = false
            } else if isOpen, !words.hasPrefix("* ") {
                paragraphs[paragraphs.count - 1] += " " + words
            } else {
                paragraphs.append(words)
                isOpen = true
            }
        }
        return paragraphs.joined(separator: "\n\n")
    }
}
