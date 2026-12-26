import LoopiDesign
import SwiftUI

/// The main button of a form. While the form is on its way it shows that.
struct SendButton: View {
    let title: LocalizedStringResource
    @Binding var isSending: Bool

    @Environment(\.colorScheme) private var scheme

    var body: some View {
        Button {
            isSending = true
        } label: {
            Text(title)
                .opacity(isSending ? 0 : 1)
                .overlay {
                    if isSending { ProgressView().tint(AuraColor.actionGot.color(in: scheme)) }
                }
        }
        .buttonStyle(.main)
        .controlSize(.large)
        .allowsHitTesting(!isSending)
    }
}
