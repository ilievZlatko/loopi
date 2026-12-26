import LoopiDesign
import SwiftUI

/// The bookmark on a line or a stop. Saved, it is filled.
struct SaveButton: View {
    let isSaved: Bool
    let toggle: () -> Void

    var body: some View {
        Button(action: toggle) {
            Label {
                Text(isSaved ? .savedRemove : .savedSave)
            } icon: {
                Image(icon: isSaved ? .bookmarkSimpleFill : .bookmarkSimple)
            }
        }
        .sensoryFeedback(.selection, trigger: isSaved)
    }
}
