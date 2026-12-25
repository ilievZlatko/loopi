import LoopiCore
import LoopiDesign
import LoopiStore
import SwiftUI

/// The cities Loopi works in, to pick the rider's.
struct CityChoice: View {
    @Environment(Preferences.self) private var preferences

    var body: some View {
        CitiesLoader { cities in
            ChoiceCard(cities, chosen: preferences.city?.id, choose: preferences.choose) { city in
                CityRow(city: city)
            }
        }
    }
}
