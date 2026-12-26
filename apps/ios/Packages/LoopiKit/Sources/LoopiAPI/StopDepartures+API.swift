import LoopiCore

extension StopDepartures {
    init(_ dto: Components.Schemas.NextDeparturesDto) {
        self.init(
            at: dto.at,
            isFromEndedTimetable: dto.timetableEstimated,
            departures: dto.departures.map(Departure.init)
        )
    }
}
