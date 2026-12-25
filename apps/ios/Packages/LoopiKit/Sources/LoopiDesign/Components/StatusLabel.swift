import SwiftUI

/// How sure a time is. Always an icon and a word, never a colour alone.
public struct StatusLabel: View {
    public enum Status: CaseIterable, Sendable {
        case live, late, estimated, timetable, noLiveData

        var icon: Icon {
            switch self {
            case .live: .broadcastFill
            case .late: .warningFill
            case .estimated, .timetable: .clock
            case .noLiveData: .wifiSlash
            }
        }
    }

    private let status: Status
    private let words: Text

    public init(_ status: Status, _ words: Text) {
        self.status = status
        self.words = words
    }

    public var body: some View {
        HStack(spacing: 5) {
            IconView(status.icon, size: 16, growsLike: .footnote)
                .foregroundStyle(.textInk)
            words
                .textStyle(.captionSemiBold)
                .foregroundStyle(.textSub)
        }
    }
}
