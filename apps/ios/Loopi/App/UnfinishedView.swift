import LoopiCore
import LoopiDesign
import SwiftUI

/// Stands in a tab until its screen is built.
struct UnfinishedView: View {
    let tab: AppTab
    let city: City

    var body: some View {
        EmptyScreen(
            icon: tab.icon(isSelected: true), title: Text(city.name(in: .ofTheApp)),
            text: .tabUnfinishedText)
    }
}
