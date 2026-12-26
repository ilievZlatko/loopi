import LoopiCore
import LoopiDesign
import SwiftUI

/// The two ends of a trip. The rider types into the one they are choosing.
struct PlanCard: View {
    let from: Trip.End
    let to: Trip.End?
    @Binding var field: PlanField
    @Binding var words: String
    let turn: () -> Void

    @FocusState private var isTyping: Bool

    var body: some View {
        HStack(spacing: Space.m) {
            VStack(spacing: 0) {
                row(.from, label: .planFrom, end: from) {
                    Circle()
                        .fill(.rideFill)
                        .strokeBorder(.rideOn, lineWidth: 2)
                        .frame(width: 15, height: 15)
                }
                RowLine().padding(.leading, Self.icons + Space.m)
                row(.to, label: .planTo, end: to) {
                    IconView(.mapPinFill, size: 24)
                }
            }
            Button(action: turn) {
                IconView(.arrowsDownUp, size: 20)
                    .frame(width: Size.round, height: Size.round)
                    .background(.mapLand, in: .circle)
                    .contentShape(.circle)
            }
            .buttonStyle(.plain)
            .accessibilityLabel(Text(.planTurn))
        }
        .padding(.leading, 18)
        .padding(.trailing, Space.m)
        .padding(.vertical, Space.xs)
        .glassCard()
        .onAppear { isTyping = true }
        .onChange(of: field) { isTyping = true }
    }

    private static let icons: CGFloat = 26

    private func row(
        _ own: PlanField, label: LocalizedStringResource, end: Trip.End?,
        @ViewBuilder icon: () -> some View
    ) -> some View {
        HStack(spacing: Space.m) {
            icon()
                .frame(width: Self.icons)
                .accessibilityHidden(true)
            VStack(alignment: .leading, spacing: 0) {
                Text(label)
                    .textStyle(.noteSemiBold)
                    .accessibilityHidden(true)
                if own == field {
                    TextField(text: $words, prompt: prompt(end)) { Text(label) }
                        .textStyle(.rowBold)
                        .autocorrectionDisabled()
                        .submitLabel(.search)
                        .focused($isTyping)
                        .accessibilityLabel(Text(label))
                        // What is there now, for somebody who can't see the prompt.
                        .accessibilityHint(prompt(end))
                } else {
                    Text(verbatim: end?.title ?? String(localized: .planWhere))
                        .textStyle(.rowBold)
                        .lineLimit(1)
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .frame(minHeight: 62)
        .contentShape(.rect)
        .onTapGesture {
            if own == field { isTyping = true } else { field = own }
        }
        .accessibilityElement(children: own == field ? .contain : .ignore)
        .accessibilityLabel(own == field ? Text(verbatim: "") : Text(label))
        .accessibilityValue(own == field ? Text(verbatim: "") : prompt(end))
        .accessibilityAddTraits(own == field ? [] : .isButton)
    }

    private func prompt(_ end: Trip.End?) -> Text {
        Text(verbatim: end?.title ?? String(localized: .planWhere))
            .foregroundStyle(.textInk)
    }
}
