import Foundation
import LoopiCore

extension CityAlerts {
    init(_ dto: Components.Schemas.AlertsDto, askedAt: Date) {
        self.init(
            isAvailable: dto.available, alerts: dto.alerts.map(ServiceAlert.init),
            askedAt: askedAt)
    }
}

extension ServiceAlert {
    init(_ dto: Components.Schemas.AlertDto) {
        self.init(
            id: dto.id, effect: Effect(named: dto.effect), text: dto.text,
            language: dto.language, lines: dto.lines.map(Line.init), start: dto.startsAt,
            // Only a web page: the address comes from outside.
            address: dto.url.flatMap(URL.init(string:)).flatMap {
                ["https", "http"].contains($0.scheme?.lowercased()) ? $0 : nil
            })
    }
}
