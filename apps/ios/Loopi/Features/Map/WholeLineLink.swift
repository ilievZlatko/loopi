import LoopiCore
import LoopiDesign
import SwiftUI

/// Leads from a card on the map to the page of its line.
struct WholeLineLink: View {
    let id: Line.ID
    let direction: LineDirection.ID?
    let city: City

    var body: some View {
        NavigationLink(value: LinePage(lineID: id, direction: direction, city: city)) {
            HStack(spacing: Space.s) {
                IconView(.rows, size: 20)
                Text(.mapRideLine)
            }
        }
        .buttonStyle(.quiet(on: .sheet))
    }
}
