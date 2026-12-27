import SwiftUI

/// Two or three views of the same thing. The one that shows is filled dark.
public struct PillSwitch<Value: Hashable>: View {
    private let options: [Value]
    private let title: (Value) -> Text
    private let glass: AuraGlass
    @Binding private var chosen: Value

    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    /// - Parameter glass: `.sheet` on a map.
    public init(
        _ options: [Value], chosen: Binding<Value>, on glass: AuraGlass = .clear,
        title: @escaping (Value) -> Text
    ) {
        self.options = options
        self.title = title
        self.glass = glass
        _chosen = chosen
    }

    public var body: some View {
        HStack(spacing: 0) {
            ForEach(options, id: \.self) { option in
                let isChosen = option == chosen
                Button {
                    withAnimation(reduceMotion ? nil : .snappy(duration: 0.2)) { chosen = option }
                } label: {
                    title(option)
                        .textStyle(.smallBold)
                        .lineLimit(1)
                        .foregroundStyle(isChosen ? .actionGot : .textInk)
                        .padding(.horizontal, Space.l)
                        .frame(minWidth: 96, minHeight: Size.tap)
                        .background { if isChosen { Capsule().fill(.actionGo) } }
                        .contentShape(.capsule)
                }
                .buttonStyle(.plain)
                .accessibilityAddTraits(isChosen ? .isSelected : [])
            }
        }
        .padding(Space.xs)
        .glass(glass, in: .capsule)
        .accessibilityElement(children: .contain)
    }
}
