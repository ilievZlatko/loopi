import SwiftUI

/// A card of rows to choose one from. The chosen one stands on glass of its own
/// and has a tick, so it's clear without colour.
public struct ChoiceCard<Choice: Identifiable, Row: View>: View {
    private let choices: [Choice]
    private let chosen: Choice.ID?
    private let choose: (Choice) -> Void
    private let row: (Choice) -> Row

    public init(
        _ choices: [Choice], chosen: Choice.ID?, choose: @escaping (Choice) -> Void,
        @ViewBuilder row: @escaping (Choice) -> Row
    ) {
        self.choices = choices
        self.chosen = chosen
        self.choose = choose
        self.row = row
    }

    public var body: some View {
        VStack(spacing: 0) {
            ForEach(choices.indices, id: \.self) { index in
                let choice = choices[index]
                let isChosen = choice.id == chosen
                if index > 0 {
                    // No line next to the chosen row: its glass is the edge there.
                    let touchesChosen = isChosen || choices[index - 1].id == chosen
                    RowLine()
                        .padding(.horizontal, 14)
                        .opacity(touchesChosen ? 0 : 1)
                }
                Button {
                    choose(choice)
                } label: {
                    HStack(spacing: Space.m) {
                        row(choice)
                            .frame(maxWidth: .infinity, alignment: .leading)
                        IconView(.checkCircleFill, size: 28, growsLike: .title3)
                            .opacity(isChosen ? 1 : 0)
                    }
                    .padding(.leading, 18)
                    .padding(.trailing, Space.m)
                    .padding(.vertical, 10)
                    .background {
                        if isChosen {
                            Color.clear.glass(
                                .clear, in: .rect(cornerRadius: Radius.card - Space.xs))
                        }
                    }
                }
                .buttonStyle(.row)
                .accessibilityAddTraits(isChosen ? .isSelected : [])
            }
        }
        .padding(6)
        .glassCard()
    }
}
