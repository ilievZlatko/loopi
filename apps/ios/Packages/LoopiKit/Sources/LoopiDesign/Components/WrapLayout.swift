import SwiftUI

/// Things beside each other that go on in the next row when the first is full.
public struct WrapLayout: Layout {
    private let spacing: CGFloat

    public init(spacing: CGFloat = Space.s) {
        self.spacing = spacing
    }

    public func sizeThatFits(
        proposal: ProposedViewSize, subviews: Subviews, cache: inout ()
    ) -> CGSize {
        let sizes = subviews.map { $0.sizeThatFits(.unspecified) }
        return Self.arrange(sizes, width: proposal.width ?? .infinity, spacing: spacing).size
    }

    public func placeSubviews(
        in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()
    ) {
        let sizes = subviews.map { $0.sizeThatFits(.unspecified) }
        let frames = Self.arrange(sizes, width: bounds.width, spacing: spacing).frames
        for (subview, frame) in zip(subviews, frames) {
            subview.place(
                at: CGPoint(x: bounds.minX + frame.minX, y: bounds.minY + frame.midY),
                anchor: .leading, proposal: ProposedViewSize(frame.size))
        }
    }

    /// Where each one stands, in the middle of its row.
    static func arrange(_ sizes: [CGSize], width: CGFloat, spacing: CGFloat)
        -> (frames: [CGRect], size: CGSize)
    {
        var frames: [CGRect] = []
        var rowStart = 0
        var x: CGFloat = 0
        var y: CGFloat = 0
        var rowHeight: CGFloat = 0

        func endRow() {
            for index in rowStart..<frames.count {
                frames[index].origin.y = y + (rowHeight - frames[index].height) / 2
            }
        }

        for size in sizes {
            if x > 0, x + size.width > width {
                endRow()
                rowStart = frames.count
                x = 0
                y += rowHeight + spacing
                rowHeight = 0
            }
            // One wider than the whole row gets the row.
            let fitting = CGSize(width: min(size.width, width), height: size.height)
            frames.append(CGRect(origin: CGPoint(x: x, y: y), size: fitting))
            x += fitting.width + spacing
            rowHeight = max(rowHeight, size.height)
        }
        endRow()
        return (
            frames,
            CGSize(width: frames.map(\.maxX).max() ?? 0, height: y + rowHeight)
        )
    }
}
