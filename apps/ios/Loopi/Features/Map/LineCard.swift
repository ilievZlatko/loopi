import LoopiCore
import LoopiDesign
import SwiftUI

/// The line whose whole way the map shows.
struct LineCard: View {
    let way: MapChoice.Way
    let route: RouteModel
    let city: City
    let close: () -> Void

    var body: some View {
        MapCard(close: close) {
            LineHeading(line: way.line.name, destination: way.destination)
        } content: {
            status
        } footer: {
            WholeLineLink(id: way.line.id, direction: way.direction, city: city)
        }
    }

    @ViewBuilder private var status: some View {
        if let error = route.error {
            StatusLabel(.noLiveData, Text(error == .offline ? .mapOffline : .mapStuck))
        } else if !way.line.isLive {
            StatusLabel(.timetable, Text(.cityTimetable))
        } else if route.direction != nil, route.vehicles.isEmpty {
            StatusLabel(.noLiveData, Text(.mapQuiet))
        } else {
            StatusLabel(.live, Text(.statusLive))
        }
    }
}
