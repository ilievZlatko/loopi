import Foundation

/// The trip the rider is making now: the plan, what we heard since, and what we
/// told them. It never holds where they are, and written down, not even where
/// they started.
public struct LiveTrip: Hashable, Codable, Sendable {
    public let trip: Trip
    public let city: City
    /// As it was when they started it.
    public let plan: Journey
    /// Whether its times come from an earlier week, because the timetable has ended.
    public let isFromEndedTimetable: Bool
    public let startedAt: Date
    public private(set) var told: Set<TripAlert.ID>
    /// The legs that the rider said they are on.
    private var onBoard: Set<Int>
    /// When they set off on foot. From then on a late vehicle means a wait.
    private var leftAt: Date?

    // The rest is only true for a short time, so it isn't kept.
    private var news: [String: RideNews] = [:]
    private var offRoute = OffRouteWatch()

    private enum CodingKeys: CodingKey {
        case trip, city, plan, isFromEndedTimetable, startedAt, told, onBoard, leftAt
    }

    /// A trip that isn't over so long after its planned end was forgotten, in seconds.
    private static let longest: TimeInterval = 60 * 60
    /// Sooner than this it isn't worth saying when to leave, in seconds.
    private static let soon: TimeInterval = 30

    public init(
        trip: Trip, city: City, plan: Journey, isFromEndedTimetable: Bool, startedAt: Date
    ) {
        self.trip = trip
        self.city = city
        self.plan = plan
        self.isFromEndedTimetable = isFromEndedTimetable
        self.startedAt = startedAt
        // Too late for what was due before, and "leave now" is what they do.
        let alerts = TripPath(plan).alerts()
        told = Set(
            alerts.filter { $0.kind == .busDue && $0.due <= startedAt }.map(\.id))
        onBoard = []
    }

    public func encode(to encoder: any Encoder) throws {
        var values = encoder.container(keyedBy: CodingKeys.self)
        try values.encode(trip, forKey: .trip)
        try values.encode(city, forKey: .city)
        try values.encode(plan.withoutRider(of: trip), forKey: .plan)
        try values.encode(isFromEndedTimetable, forKey: .isFromEndedTimetable)
        try values.encode(startedAt, forKey: .startedAt)
        try values.encode(told, forKey: .told)
        try values.encode(onBoard, forKey: .onBoard)
        try values.encodeIfPresent(leftAt, forKey: .leftAt)
    }

    // MARK: What happens

    /// - Parameter latest: `nil` when there was none: what we know gets old by itself.
    public mutating func hear(_ latest: RideNews?, of ride: JourneyRide) {
        guard let latest else { return }
        news[ride.tripID] = latest.following(news[ride.tripID])
    }

    /// What we heard last about a ride.
    public func news(of ride: JourneyRide) -> RideNews? { news[ride.tripID] }

    public mutating func confirmBoarding(ofLeg leg: Int) { onBoard.insert(leg) }

    /// "Keep going" when they are off the route.
    public mutating func keepGoing() { offRoute.keepGoing() }

    public func offersNewRoute(at now: Date) -> Bool { offRoute.offersNewRoute(at: now) }

    /// Takes note of a moment.
    /// - Returns: What to tell the rider now. Each comes only once.
    public mutating func take(_ moment: TripMoment) -> [TripAlert] {
        if leftAt == nil, moment.leg == 0, case .walk(let walk, _) = moment.step {
            leftAt = walk.start
        }
        if moment.at >= plan.start { offRoute.note(metresOff: moment.metresOff, at: moment.at) }
        let due = alerts(in: moment).due(
            at: moment.at, distance: moment.isPlaceKnown ? moment.distance : nil, told: told)
        told.formUnion(due.map(\.id))
        return due
    }

    /// All alerts of the trip, by the times of a moment.
    public func alerts(in moment: TripMoment) -> [TripAlert] {
        let start = moment.journey.start
        var alerts = TripPath(moment.journey).alerts()
        if plan.legs.first?.ride == nil, plan.start.timeIntervalSince(startedAt) > TripRules.due {
            alerts.insert(
                TripAlert(.leave, due: start, until: start + TripRules.due), at: 0)
        }
        return alerts
    }

    public func isOver(at moment: TripMoment) -> Bool {
        moment.step == .arrived || told.contains(TripAlert.Kind.arrived.rawValue)
            || moment.at.timeIntervalSince(
                max(plan.end, moment.journey.rides.last?.end ?? plan.end))
                > Self.longest
    }

    // MARK: What is true now

    /// - Parameter fix: Where the rider is. One that isn't good enough is as good as none.
    public func moment(at now: Date, fix: RiderFix? = nil) -> TripMoment {
        var legs = withNews(at: now)
        var path = TripPath(Journey(legs: legs, isBest: plan.isBest))
        let place = fix.flatMap { $0.isUsable(at: now) ? $0.place : nil }
        let located = place.flatMap { path.distance(of: $0, at: now) }
        if let located, let better = estimated(legs, at: now, distance: located, on: path) {
            legs = better
            path = TripPath(Journey(legs: legs, isBest: plan.isBest))
        }
        let journey = Journey(legs: legs, isBest: plan.isBest)
        let byClock = journey.step(at: now)
        let ofVehicle = located == nil ? distanceOfVehicle(at: now, in: byClock, on: path) : nil
        let known = located ?? ofVehicle
        let distance = known ?? path.distance(at: now)
        let (step, leg) = self.step(
            of: journey, on: path, at: now, distance: known, byClock: byClock)
        let part = path.parts.indices.contains(leg) ? path.parts[leg] : nil
        let latest = step.ride.flatMap { news[$0.tripID] }
        var progress = 0.0
        if case .ride = step, let part, part.length > 0 {
            progress = min(max((distance - part.start) / part.length, 0), 1)
        }
        return TripMoment(
            at: now, journey: journey, step: step, leg: leg,
            source: located != nil ? .rider : ofVehicle != nil ? .vehicle : .clock,
            distance: distance, progress: progress,
            stopsAhead: stopsAhead(in: step, of: part, on: path, from: distance, at: now),
            vehicle: latest?.vehicle.flatMap { $0.isLive(at: now) ? $0 : nil },
            heardAt: latest.flatMap { $0.certainty == .scheduled ? nil : $0.at }
                ?? step.ride?.seenAt,
            missedChange: journey.missedChange(after: leg),
            asksAboutBoarding: asksAboutBoarding(at: now, distance: located, on: path),
            // On a walk whose streets weren't kept, nobody can be off the route.
            metresOff: place.flatMap { place in
                byClock.isWithoutPath ? nil : path.nearest(to: place)?.away
            })
    }

    /// The legs with the news of their vehicles. The rider leaves for the first one
    /// later when it is late, and walks on as soon as they get off.
    private func withNews(at now: Date) -> [JourneyLeg] {
        var legs = plan.legs.map { leg in
            leg.ride.map { ride in
                .ride(
                    news[ride.tripID].map { ride.with($0, at: now) }
                        ?? ride.settled(at: now, askedAt: startedAt))
            } ?? leg
        }
        moveWalks(in: &legs)
        return legs
    }

    private func moveWalks(in legs: inout [JourneyLeg]) {
        var arrived: Date?
        for index in legs.indices {
            switch legs[index] {
            case .ride(let ride):
                arrived = ride.end
            case .walk(let walk):
                if let start = arrived {
                    let moved = walk.moved(toStart: start)
                    legs[index] = .walk(moved)
                    arrived = moved.end
                } else if let leftAt {
                    legs[index] = .walk(walk.moved(toStart: leftAt))
                } else if let ride = legs.lazy.compactMap(\.ride).first,
                    let planned = plan.rides.first
                {
                    // With as much time to spare as was planned.
                    legs[index] = .walk(
                        walk.moved(
                            toStart: walk.start + ride.start.timeIntervalSince(planned.start)))
                }
            }
        }
    }

    /// The legs with times that the rider's own place on the way shows, where
    /// nothing better is known.
    private func estimated(
        _ legs: [JourneyLeg], at now: Date, distance: Double, on path: TripPath
    ) -> [JourneyLeg]? {
        guard let part = path.part(at: distance), part.length > 0 else { return nil }
        let share = (distance - part.start) / part.length
        var legs = legs
        switch part.leg {
        case .ride(let ride):
            guard ride.certainty != .live, distance > part.start + TripRules.offRoute else {
                return nil
            }
            legs[part.index] = .ride(ride.with(share: share, at: now))
            moveWalks(in: &legs)
        case .walk(let walk):
            // They haven't left yet.
            if part.index == 0, walk.start > now, distance < TripRules.arrived { return nil }
            legs[part.index] = .walk(walk.moved(toStart: now - walk.seconds * share))
        }
        return legs
    }

    /// How far along the vehicle that the rider is in has come.
    private func distanceOfVehicle(at now: Date, in step: TripStep, on path: TripPath) -> Double? {
        guard case .ride(let ride) = step,
            let vehicle = news[ride.tripID]?.vehicle, vehicle.isLive(at: now),
            let part = path.parts.first(where: { $0.leg.ride?.tripID == ride.tripID }),
            let nearest = ride.path.nearest(to: vehicle.location),
            nearest.away <= TripRules.offRoute
        else { return nil }
        return part.start + nearest.along
    }

    private func step(
        of journey: Journey, on path: TripPath, at now: Date, distance: Double?, byClock: TripStep
    ) -> (TripStep, Int) {
        let clockLeg = journey.legs.firstIndex { now < $0.end } ?? journey.legs.count
        if journey.legs.first?.ride == nil, clockLeg == 0,
            journey.start.timeIntervalSince(now) > Self.soon,
            (distance ?? 0) < TripRules.arrived
        {
            return (.leave(at: journey.start), 0)
        }
        guard let distance, var part = path.part(at: distance) else { return (byClock, clockLeg) }
        if distance >= part.end - TripRules.arrived {
            guard part.index + 1 < path.parts.count else { return (.arrived, part.index + 1) }
            part = path.parts[part.index + 1]
        }
        let isWaiting =
            now < part.leg.start && !onBoard.contains(part.index)
            && distance <= part.start + TripRules.offRoute
        return (journey.step(ofLeg: part.index, isWaiting: isWaiting), part.index)
    }

    private func stopsAhead(
        in step: TripStep, of part: TripPath.Part?, on path: TripPath, from distance: Double,
        at now: Date
    ) -> [TripMoment.StopAhead] {
        guard case .ride(let ride) = step, let part, part.length > 0 else { return [] }
        let known = news[ride.tripID].flatMap { $0.at.isFresh(at: now) ? $0.times : nil } ?? [:]
        let marks = path.stops(of: part)
        // The last one stays until they are off.
        let ahead = marks.dropLast().filter { $0.distance > distance } + marks.suffix(1)
        var last = now
        return ahead.map { mark in
            let time =
                mark.stop.id == ride.to.id
                ? ride.end : known[mark.stop.id] ?? path.time(at: mark.distance, on: part)
            last = max(last, time)
            return TripMoment.StopAhead(
                stop: mark.stop, time: last, place: (mark.distance - part.start) / part.length)
        }
    }

    private func asksAboutBoarding(at now: Date, distance: Double?, on path: TripPath) -> Bool {
        guard
            let part = path.rideToAskAbout(at: now, distance: distance, onBoard: onBoard)
        else { return false }
        return now >= part.leg.start + Self.soon
    }
}

extension TripStep {
    fileprivate var isWithoutPath: Bool {
        if case .walk(let walk, _) = self { walk.path.length == 0 } else { false }
    }
}

extension Journey {
    /// The same, without the streets that lead to or from where the rider is.
    fileprivate func withoutRider(of trip: Trip) -> Journey {
        var legs = legs
        if trip.from == .rider, case .walk(let walk) = legs.first {
            legs[0] = .walk(walk.with(path: RoutePath(walk.path.points.suffix(1))))
        }
        if trip.to == .rider, case .walk(let walk) = legs.last {
            legs[legs.count - 1] = .walk(walk.with(path: RoutePath(walk.path.points.prefix(1))))
        }
        return Journey(legs: legs, isBest: isBest)
    }

    /// The first ride after a leg that the rider is too late for.
    func missedChange(after leg: Int) -> JourneyRide? {
        guard leg < legs.count else { return nil }
        return zip(legs[leg...], legs[leg...].dropFirst()).lazy.compactMap { leg, next in
            next.ride.flatMap { leg.end.timeIntervalSince($0.start) > 30 ? $0 : nil }
        }.first
    }
}
