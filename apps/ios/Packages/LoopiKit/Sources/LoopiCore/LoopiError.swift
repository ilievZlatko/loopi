/// Why the API gave no answer, as far as a screen has to tell them apart.
public enum LoopiError: Error, Equatable, Sendable {
    /// No connection, or no answer in time.
    case offline
    /// The API said no. Act on the code; the message is for developers.
    case refused(status: Int, code: String, message: String)
    /// An answer this version of the app doesn't understand.
    case unreadable

    /// A point that no city's lines serve.
    public var isOutsideServiceArea: Bool {
        if case .refused(_, "outside_service_area", _) = self { true } else { false }
    }

    /// A stop or line that the city's timetable doesn't have, maybe not any more.
    public var isNotInTimetable: Bool {
        guard case .refused(_, let code, _) = self else { return false }
        return code == "stop_not_found" || code == "line_not_found"
    }

    /// A vehicle that hasn't told where it is for too long.
    public var isNoVehicle: Bool {
        if case .refused(_, "vehicle_not_found", _) = self { true } else { false }
    }
}
