import LoopiCore
import Testing

struct CityTests {
    @Test func fallsBackToTheEnglishNameAndThenTheId() {
        #expect(city(names: [.english: "Varna", .german: "Warna"]).name(in: .german) == "Warna")
        #expect(city(names: [.english: "Varna"]).name(in: .ukrainian) == "Varna")
        #expect(city(names: [:]).name(in: .bulgarian) == "varna")
    }

    private func city(names: [Language: String]) -> City {
        City(
            id: "varna", names: names, center: Coordinate(latitude: 43.2, longitude: 27.9),
            area: nil,
            timeZone: "Europe/Sofia", isLive: false,
            credit: DataCredit(name: "Source", address: nil)
        )
    }
}
