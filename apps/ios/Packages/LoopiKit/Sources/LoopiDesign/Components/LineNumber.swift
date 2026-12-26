import SwiftUI

/// The number of a line, the same for every line and kind of vehicle.
public struct LineNumber: View {
    public enum Place {
        case list
        /// At the top of the line's own page.
        case title
        /// The small dark label under a bus on the map.
        case bus
    }

    private let number: String
    private let place: Place

    public init(_ number: String, on place: Place = .list) {
        self.number = number
        self.place = place
    }

    public var body: some View {
        let isInList = place != .bus
        Text(verbatim: number)
            .textStyle(style)
            .lineLimit(1)
            .foregroundStyle(isInList ? .textInk : .actionGot)
            .padding(.horizontal, isInList ? 14 : Space.m)
            .padding(.vertical, isInList ? Space.xs : 2)
            .background {
                Capsule()
                    .fill(isInList ? .mapLand : .actionGo)
                    .strokeBorder(isInList ? .surfaceEdge : .actionGot, lineWidth: isInList ? 1 : 2)
            }
            .fixedSize()
    }

    private var style: AuraText {
        switch place {
        case .list: .rowBold
        case .title: .headingBold
        case .bus: .lineNumber
        }
    }
}
