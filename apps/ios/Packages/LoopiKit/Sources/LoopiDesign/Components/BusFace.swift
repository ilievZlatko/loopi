import SwiftUI

/// Loopi's bus, from the logo. Asleep, it only says what the timetable says.
struct BusFace: View {
    private let bodyColor: AuraColor
    private let faceColor: AuraColor
    private let isAwake: Bool

    init(body: AuraColor, face: AuraColor, isAwake: Bool = true) {
        bodyColor = body
        faceColor = face
        self.isAwake = isAwake
    }

    var body: some View {
        ZStack {
            Image(icon: .busBody)
                .resizable()
                .foregroundStyle(bodyColor)
            Image(icon: isAwake ? .busFace : .busFaceAsleep)
                .resizable()
                .foregroundStyle(faceColor)
        }
        .scaledToFit()
    }
}
