import LoopiCore
import LoopiDesign
import SwiftUI

/// Nothing saved in this city yet: how to begin.
struct SavedNothing: View {
    let city: City

    @Environment(Navigator.self) private var navigator

    var body: some View {
        EmptyScreen(
            icon: .bookmarkSimpleFill, title: Text(.savedEmptyTitle), text: .savedEmptyText
        ) {
            NavigationLink(value: PlacePage(step: .search(.home), city: city)) {
                HStack(spacing: Space.s) {
                    IconView(.houseFill, size: 22)
                    Text(.savedAddHome)
                }
            }
            .buttonStyle(.main)
            .controlSize(.large)
            Button(action: navigator.openMap) {
                HStack(spacing: Space.s) {
                    IconView(.mapTrifoldFill, size: 20)
                    Text(.savedFindStop)
                }
            }
            .buttonStyle(.quiet)
        }
    }
}
