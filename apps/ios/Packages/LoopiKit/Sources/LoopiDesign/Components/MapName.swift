import SwiftUI

/// The name of a place beside its marker on the map.
public struct MapName: View {
    private let name: String

    public init(_ name: String) {
        self.name = name
    }

    public var body: some View {
        Text(verbatim: name)
            .textStyle(.smallBold)
            .foregroundStyle(.textInk)
            .lineLimit(3)
            .multilineTextAlignment(.center)
            .padding(.horizontal, 9)
            .padding(.vertical, 3)
            .background(.surfaceBase, in: .rect(cornerRadius: 13))
    }
}
