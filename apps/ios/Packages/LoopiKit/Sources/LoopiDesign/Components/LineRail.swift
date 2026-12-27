import SwiftUI

/// The ride bar, standing beside the stops of a line, with every vehicle on it.
/// Up to the vehicle that comes for the rider it is coral, or with a timetable's
/// vehicle a dashed outline.
///
/// VoiceOver skips it. The rows beside it say where the vehicles are.
public struct LineRail: View {
    public struct Vehicle: Hashable, Sendable {
        /// The place of its next stop in the line.
        public let next: Int
        public let isLive: Bool

        public init(next: Int, isLive: Bool) {
            self.next = next
            self.isLive = isLive
        }
    }

    public static let width = LineRailLayout.width

    private let layout: LineRailLayout
    private let boarding: Int?
    private let vehicles: [Vehicle]
    private let coming: Vehicle?

    /// - Parameters:
    ///   - stops: the middle of each stop's row, from the top.
    ///   - boarding: the place of the rider's stop.
    ///   - coming: the vehicle that comes for the rider.
    public init(stops: [CGFloat], boarding: Int?, vehicles: [Vehicle], coming: Vehicle?) {
        layout = LineRailLayout(stops: stops)
        self.boarding = boarding
        self.vehicles = vehicles
        self.coming = coming
    }

    public var body: some View {
        ZStack(alignment: .top) {
            Capsule()
                .fill(.mapLand)
                .strokeBorder(.surfaceEdge, lineWidth: 1.25)
                .frame(height: max(layout.bottom - layout.top, 0))
                .offset(y: layout.top)
            if let coming, let end = layout.travelled(before: coming.next) {
                travelled(isLive: coming.isLive)
                    .frame(height: end - layout.top)
                    .offset(y: layout.top)
            }
            ForEach(layout.stops.indices, id: \.self) { index in
                // A vehicle at the first stop stands on it.
                if index > 0 || !vehicles.contains(where: { $0.next == 0 }) { dot(index) }
            }
            ForEach(vehicles, id: \.self) { vehicle in
                if let middle = layout.vehicle(before: vehicle.next) {
                    face(of: vehicle)
                        .frame(width: LineRailLayout.bus, height: LineRailLayout.bus)
                        .offset(y: middle - LineRailLayout.bus / 2)
                }
            }
        }
        .frame(width: LineRailLayout.width)
        .frame(maxHeight: .infinity, alignment: .top)
        .animation(.smooth, value: vehicles)
        .accessibilityHidden(true)
    }

    private func dot(_ index: Int) -> some View {
        let isLarge = index == boarding || index == layout.stops.count - 1
        let size = isLarge ? LineRailLayout.largeStop : LineRailLayout.stop
        let isPassed = coming.map { $0.isLive && index < $0.next } ?? false
        return Circle()
            .fill(isPassed ? .rideOn : .textInk)
            .frame(width: size, height: size)
            .offset(y: layout.stops[index] - size / 2)
    }

    private func face(of vehicle: Vehicle) -> some View {
        let isOnCoral = vehicle.isLive && (coming.map { vehicle.next <= $0.next } ?? false)
        return BusFace(
            body: isOnCoral ? .rideOn : .textInk, face: isOnCoral ? .rideFill : .mapLand,
            mood: vehicle.isLive ? .awake : .asleep)
    }

    @ViewBuilder private func travelled(isLive: Bool) -> some View {
        if isLive {
            Capsule()
                .fill(.rideFill)
                .overlay {
                    // Paler where the line begins.
                    Capsule().fill(
                        LinearGradient(
                            colors: [.white.opacity(0.5), .white.opacity(0)],
                            startPoint: .top, endPoint: .bottom))
                }
        } else {
            Capsule()
                .strokeBorder(.textInk, style: StrokeStyle(lineWidth: 2, dash: [4, 5]))
        }
    }
}
