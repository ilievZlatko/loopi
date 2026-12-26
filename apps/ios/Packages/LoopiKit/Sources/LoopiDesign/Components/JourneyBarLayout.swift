import CoreGraphics

/// How wide the parts of a journey are in its bar: by their time, but never too
/// narrow to be seen, or for a ride to be read.
struct JourneyBarLayout {
    struct Part: Equatable {
        /// Its time.
        let share: Double
        let narrowest: CGFloat
    }

    static func widths(of parts: [Part], in width: CGFloat) -> [CGFloat] {
        let needed = parts.reduce(0) { $0 + $1.narrowest }
        // Too many for the bar: then all get less.
        guard needed < width else {
            return parts.map { needed > 0 ? $0.narrowest / needed * width : 0 }
        }
        var fixed = Set<Int>()
        while true {
            let free = width - fixed.reduce(0) { $0 + parts[$1].narrowest }
            let time = parts.indices.reduce(0.0) { fixed.contains($1) ? $0 : $0 + parts[$1].share }
            let widths = parts.indices.map { index in
                fixed.contains(index) || time <= 0
                    ? parts[index].narrowest : free * CGFloat(parts[index].share / time)
            }
            let tooNarrow = parts.indices.filter {
                !fixed.contains($0) && widths[$0] < parts[$0].narrowest
            }
            if tooNarrow.isEmpty { return widths }
            fixed.formUnion(tooNarrow)
        }
    }

    /// Where a journey's bar stands on a scale of time that several share.
    static func place(from start: Double, to end: Double, narrowest: CGFloat, in width: CGFloat)
        -> (offset: CGFloat, width: CGFloat)
    {
        let own = min(max(width * CGFloat(end - start), narrowest), width)
        return (min(max(0, width * CGFloat(start)), width - own), own)
    }
}
