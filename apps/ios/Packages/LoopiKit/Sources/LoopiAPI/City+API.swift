import Foundation
import LoopiCore

extension City {
    init(_ dto: Components.Schemas.CityDto) {
        self.init(
            id: dto.id,
            names: [
                .bulgarian: dto.names.bg,
                .english: dto.names.en,
                .ukrainian: dto.names.uk,
                .german: dto.names.de,
            ],
            center: Coordinate(dto.center.value1),
            timeZone: dto.timeZone,
            isLive: dto.live,
            credit: DataCredit(name: dto.credit.name, address: URL(string: dto.credit.url))
        )
    }
}

extension Coordinate {
    init(_ dto: Components.Schemas.CityCenterDto) {
        self.init(latitude: dto.lat, longitude: dto.lon)
    }
}
