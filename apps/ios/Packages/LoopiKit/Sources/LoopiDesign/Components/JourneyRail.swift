import LoopiCore
import SwiftUI

/// A ride in the ride bar that stands beside the steps of a journey: the vehicle
/// where the rider gets on, its stops, and a large dot where they get off. Coral
/// when it is live, a dashed outline by the timetable.
///
/// It fills its frame. VoiceOver skips it: the words beside it say it all.
public struct JourneyRail: View {
    public static let width: CGFloat = 52

    private let mode: VehicleMode
    private let isLive: Bool
    private let count: Int
    private let stops: [CGFloat]

    /// - Parameters:
    ///   - count: How many stops are between the first and the last.
    ///   - stops: Where they are from the top, when their names stand beside
    ///     them. Else they share the room.
    public init(_ mode: VehicleMode, isLive: Bool, count: Int, stops: [CGFloat] = []) {
        self.mode = mode
        self.isLive = isLive
        self.count = count
        self.stops = stops
    }

    /// The middle of the vehicle and of the last stop, from the two ends.
    public static let end: CGFloat = 26

    public var body: some View {
        GeometryReader { geometry in
            let last = geometry.size.height - Self.end
            ZStack(alignment: .top) {
                background
                ForEach(places(until: last), id: \.self) { dot(8, at: $0) }
                dot(20, at: last)
                VehiclePicture(
                    mode: mode, ink: isLive ? .rideOn : .textInk,
                    face: isLive ? .rideFill : .mapLand, isAwake: isLive, diameter: Self.width
                )
                .frame(width: Self.width, height: Self.width)
                .offset(y: 2)
            }
            .frame(width: geometry.size.width)
        }
        .frame(width: Self.width)
        .accessibilityHidden(true)
    }

    private func places(until last: CGFloat) -> [CGFloat] {
        guard stops.isEmpty else { return stops }
        let first = Self.end + 24
        let room = last - 16 - first
        // Closer together they would be a line.
        let shown = min(count, Int(room / 14))
        guard shown > 0 else { return [] }
        let step = room / CGFloat(shown + 1)
        return (1...shown).map { first + step * CGFloat($0) }
    }

    private func dot(_ size: CGFloat, at middle: CGFloat) -> some View {
        Circle()
            .fill(isLive ? .rideOn : .textInk)
            .frame(width: size, height: size)
            .offset(y: middle - size / 2)
    }

    @ViewBuilder private var background: some View {
        let shape = RoundedRectangle(cornerRadius: Self.width / 2)
        if isLive {
            shape
                .fill(.rideFill)
                .overlay {
                    // Paler where the ride begins.
                    shape.fill(
                        LinearGradient(
                            colors: [.white.opacity(0.5), .white.opacity(0)],
                            startPoint: .top, endPoint: .bottom))
                }
        } else {
            shape.strokeBorder(.textInk, style: StrokeStyle(lineWidth: 2, dash: [4, 5]))
        }
    }
}
