/// How the app looks: like the phone, or always the same.
public enum Theme: String, CaseIterable, Identifiable, Sendable {
    case automatic, light, dark

    public var id: Self { self }
}
