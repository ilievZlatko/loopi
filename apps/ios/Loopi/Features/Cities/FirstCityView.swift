import LoopiDesign
import SwiftUI

/// Asks for the city once, before anything else: every tab is about one.
struct FirstCityView: View {
    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: Space.xl) {
                ScreenTitle(Text(.cityTitle))
                CityChoice()
                Text(.cityText)
                    .textStyle(.bodyText)
                    .foregroundStyle(.textSub)
                    .padding(.horizontal, Space.s)
            }
            .padding(.horizontal, Space.l)
            .padding(.vertical, Space.xl)
        }
        .background { AuraBackground() }
    }
}
