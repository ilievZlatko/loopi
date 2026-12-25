import LoopiCore
import LoopiDesign
import SwiftUI

struct CityList: View {
    let cities: [City]

    var body: some View {
        VStack(spacing: 0) {
            ForEach(cities) { city in
                CityRow(city: city)
                if city.id != cities.last?.id {
                    Rectangle()
                        .fill(.surfaceLine)
                        .frame(height: 1)
                }
            }
        }
        .padding(.horizontal, Space.xl)
        .padding(.vertical, Space.s)
        .glassCard()
    }
}
