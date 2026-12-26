import LoopiCore
import LoopiDesign
import SwiftUI

/// The stops of a line one under the other. Today with their next two times and
/// the vehicles between them, on another day with the first and last.
struct LineStopsCard: View {
    let line: LineDay
    let direction: LineDirection
    /// `nil` is today.
    let day: ServiceDay?
    let vehicles: LineVehicles?
    let rider: Coordinate?
    let city: City

    private var isToday: Bool { day == nil }

    @State private var middles: [Int: CGFloat] = [:]
    @Environment(MapModel.self) private var map

    var body: some View {
        TimelineView(.periodic(from: .now, by: 5)) { timeline in
            // Late at night, or hours without a connection, no next one is left.
            let areNext = isToday && line.hasNext(at: timeline.date, on: direction)
            VStack(alignment: .leading, spacing: Space.s) {
                header(at: timeline.date, areNext: areNext)
                stops(at: timeline.date, areNext: areNext)
            }
        }
        .padding(18)
        .glassCard()
    }

    private func header(at now: Date, areNext: Bool) -> some View {
        HStack(alignment: .firstTextBaseline) {
            if areNext, hasNews(at: now) {
                StatusLabel(.live, Text(.statusLive))
            } else {
                StatusLabel(.timetable, Text(.statusTimetable))
            }
            Spacer()
            Text(areNext ? .lineNext : .lineEnds)
                .textStyle(.captionSemiBold)
                .foregroundStyle(.textSub)
                .multilineTextAlignment(.trailing)
        }
    }

    private func hasNews(at now: Date) -> Bool {
        direction.stops.contains { stop in
            stop.next(at: now, askedAt: line.askedAt).contains { $0.certainty != .scheduled }
        }
    }

    private func stops(at now: Date, areNext: Bool) -> some View {
        let boarding = rider.flatMap(direction.stop(near:)).flatMap(direction.stops.firstIndex(of:))
        let marks = marks(at: now)
        return VStack(alignment: .leading, spacing: 0) {
            ForEach(direction.stops.indices, id: \.self) { index in
                let stop = direction.stops[index]
                NavigationLink(value: timetable(of: stop.stop)) {
                    LineStopRow(
                        stop: stop, times: times(at: stop, now: now, areNext: areNext),
                        areNext: areNext,
                        walk: index == boarding
                            ? rider.map(stop.stop.walkingMinutes(from:)) : nil,
                        isNextStop: marks.contains { $0.next == index },
                        timeZone: city.timeZone)
                }
                .buttonStyle(.row)
                .onGeometryChange(for: CGFloat.self) {
                    $0.frame(in: .named(Self.space)).midY
                } action: {
                    middles[index] = $0
                }
            }
        }
        .padding(.leading, LineRail.width + Space.l)
        .overlay(alignment: .topLeading) {
            LineRail(
                stops: direction.stops.indices.compactMap { middles[$0] }, boarding: boarding,
                vehicles: marks, coming: coming(to: boarding, among: marks))
        }
        .coordinateSpace(.named(Self.space))
    }

    nonisolated private static let space = "line-stops"

    /// Where the vehicles are between the stops, unless that is old news.
    private func marks(at now: Date) -> [LineRail.Vehicle] {
        guard line.askedAt.isFresh(at: now) else { return [] }
        let ids = direction.stops.map(\.stop.id)
        let marks = (vehicles?.places ?? []).compactMap { place in
            place.nextStopID.flatMap { ids.firstIndex(of: $0) }.map {
                LineRail.Vehicle(next: $0, isLive: place.isLive)
            }
        }
        // Two between the same stops are one face, the live one.
        return Dictionary(marks.map { ($0.next, $0) }, uniquingKeysWith: { $0.isLive ? $0 : $1 })
            .values.sorted { $0.next < $1.next }
    }

    private func coming(to boarding: Int?, among marks: [LineRail.Vehicle]) -> LineRail.Vehicle? {
        boarding.flatMap { boarding in marks.last { $0.next <= boarding } }
    }

    private func times(at stop: LineStop, now: Date, areNext: Bool) -> [LineStop.Time] {
        guard !areNext else { return stop.next(at: now, askedAt: line.askedAt) }
        return [stop.first, stop.last].compactMap(\.self).map {
            .init(tripID: "", time: $0, scheduledTime: $0, certainty: .scheduled)
        }
    }

    private func timetable(of stop: Stop) -> TimetablePage {
        TimetablePage(
            stop: stop, ids: map.poles.ids(of: stop.id), city: city, lineID: line.line.id,
            day: day)
    }
}
