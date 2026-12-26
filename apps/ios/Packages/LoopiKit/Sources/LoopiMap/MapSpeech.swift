import LoopiCore

/// What VoiceOver calls the things on the map.
public struct MapSpeech {
    let stop: (Stop) -> String
    let vehicle: (Vehicle) -> String
    let rider: String

    public init(
        stop: @escaping (Stop) -> String, vehicle: @escaping (Vehicle) -> String, rider: String
    ) {
        self.stop = stop
        self.vehicle = vehicle
        self.rider = rider
    }
}
