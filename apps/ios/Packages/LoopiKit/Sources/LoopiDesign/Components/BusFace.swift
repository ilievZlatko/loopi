import SwiftUI

/// Loopi's bus, from the logo.
struct BusFace: View {
    private let bodyColor: AuraColor
    private let faceColor: AuraColor

    init(body: AuraColor, face: AuraColor) {
        bodyColor = body
        faceColor = face
    }

    var body: some View {
        ZStack {
            Image(decorative: Icon.busBody.rawValue, bundle: .module)
                .resizable()
                .foregroundStyle(bodyColor)
            Image(decorative: Icon.busFace.rawValue, bundle: .module)
                .resizable()
                .foregroundStyle(faceColor)
        }
        .scaledToFit()
    }
}
