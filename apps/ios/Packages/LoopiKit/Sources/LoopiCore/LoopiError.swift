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

    /// A trip that no single city's lines can make.
    public var isNotWithinOneCity: Bool {
        isOutsideServiceArea || code == "different_cities"
    }

    /// A stop or line that the city's timetable doesn't have, maybe not any more.
    public var isNotInTimetable: Bool {
        guard case .refused(_, let code, _) = self else { return false }
        return code == "stop_not_found" || code == "line_not_found"
    }

    /// The rider has to log in again.
    public var isSessionOver: Bool {
        guard case .refused(401, let code, _) = self else { return false }
        return code == "unauthorized" || code == "token_invalid"
    }

    /// Whether the same call can work a little later.
    public var isTemporary: Bool {
        guard case .refused(let status, _, _) = self else { return true }
        return status >= 500 || status == 429
    }

    /// What the API calls the reason it said no.
    public var code: String? {
        if case .refused(_, let code, _) = self { code } else { nil }
    }

    /// A vehicle that hasn't told where it is for too long.
    public var isNoVehicle: Bool {
        if case .refused(_, "vehicle_not_found", _) = self { true } else { false }
    }
}
