import LoopiCore
import LoopiDesign
import SwiftUI

/// Lines in a card, each leading to its page.
struct LineRows: View {
    let lines: [Line]
    let city: City
    /// Whether to say what runs on each: Sofia has a tram 1 and a trolleybus 1.
    let showsMode: Bool
    var news = LinesNews.known

    @Environment(\.dynamicTypeSize) private var textSize

    var body: some View {
        // Sofia has 139: only those on the screen are made.
        LazyVStack(spacing: 0) {
            ForEach(lines) { line in
                if line.id != lines.first?.id {
                    RowLine()
                        .padding(.leading, textSize.isAccessibilitySize ? 0 : 66)
                }
                NavigationLink(value: LinePage(lineID: line.id, direction: nil, city: city)) {
                    row(line)
                }
                .buttonStyle(.row)
            }
        }
        .padding(.horizontal, 18)
        .padding(.vertical, Space.xs)
        .glassCard()
    }

    private func row(_ line: Line) -> some View {
        HStack(spacing: Space.m) {
            let layout =
                textSize.isAccessibilitySize
                ? AnyLayout(VStackLayout(alignment: .leading, spacing: Space.xs))
                : AnyLayout(HStackLayout(spacing: Space.m))
            layout {
                LineNumber(line.name)
                    .frame(minWidth: 54, alignment: .leading)
                VStack(alignment: .leading, spacing: 2) {
                    Text(.linesEnds(line.from, line.to))
                        .textStyle(.bodyBold)
                    HStack(spacing: Space.m) {
                        status(of: line)
                        if showsMode {
                            Text(line.mode.name)
                                .textStyle(.captionSemiBold)
                                .foregroundStyle(.textSub)
                        }
                    }
                }
                .multilineTextAlignment(.leading)
                .frame(maxWidth: .infinity, alignment: .leading)
            }
            IconView(.caretRight, size: 18)
        }
        .padding(.vertical, Space.m)
        .accessibilityElement(children: .combine)
    }

    private func status(of line: Line) -> some View {
        // "Timetable only" is for a line that is never live.
        let words: LocalizedStringResource =
            switch news {
            case .missing: .statusTimetable
            case .known, .checking: line.isLive ? .statusLive : .cityTimetable
            }
        return StatusLabel(line.isLive && news == .known ? .live : .timetable, Text(words))
            // Its place stays free while we ask, so nothing jumps.
            .opacity(news == .checking ? 0 : 1)
            .accessibilityHidden(news == .checking)
    }
}
