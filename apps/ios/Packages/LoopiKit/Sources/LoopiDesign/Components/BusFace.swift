import SwiftUI

/// Loopi's bus, from the logo. Asleep, it only says what the timetable says; happy,
/// the rider is there.
struct BusFace: View {
    enum Mood {
        case awake, asleep, happy

        var icon: Icon {
            switch self {
            case .awake: .busFace
            case .asleep: .busFaceAsleep
            case .happy: .busFaceHappy
            }
        }
    }

    private let bodyColor: AuraColor
    private let faceColor: AuraColor
    private let mood: Mood

    init(body: AuraColor, face: AuraColor, mood: Mood = .awake) {
        bodyColor = body
        faceColor = face
        self.mood = mood
    }

    var body: some View {
        ZStack {
            Image(icon: .busBody)
                .resizable()
                .foregroundStyle(bodyColor)
            Image(icon: mood.icon)
                .resizable()
                .foregroundStyle(faceColor)
        }
        .scaledToFit()
    }
}
