/// How much time the road on Now covers: short when much leaves soon, longer
/// where little does, so the road is never empty while something is coming.
public struct RoadScale: Hashable, Sendable {
    /// From the rider's stop to the far end.
    public let minutes: Double
    /// The minutes marked beside it.
    public let ticks: [Int]

    /// Later than this, the road stays empty.
    public static let longest = all[all.count - 1].minutes

    private static let all = [
        RoadScale(minutes: 12, ticks: [5, 10]),
        RoadScale(minutes: 24, ticks: [10, 20]),
        RoadScale(minutes: 36, ticks: [15, 30]),
        RoadScale(minutes: 60, ticks: [20, 40]),
    ]

    private init(minutes: Double, ticks: [Int]) {
        self.minutes = minutes
        self.ticks = ticks
    }

    /// The shortest that has room for `count` departures, or for all there are.
    public init(for minutesLeft: [Double], count: Int = 3) {
        let coming = minutesLeft.filter { $0 <= Self.longest }.sorted()
        let last = coming.prefix(count).last ?? 0
        self = Self.all.first { last <= $0.minutes } ?? Self.all[0]
    }
}
