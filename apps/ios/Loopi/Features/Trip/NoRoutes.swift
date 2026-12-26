import LoopiCore
import LoopiDesign
import SwiftUI

/// We found no way. Never that there is none: a city's timetable can have gaps.
struct NoRoutes: View {
    let pickTime: () -> Void
    let change: () -> Void

    var body: some View {
        ScrollView {
            VStack(spacing: Space.xxl) {
                VehicleOrb(.bus, isLive: false, diameter: 150)
                VStack(spacing: Space.s) {
                    Text(.routesNoneTitle)
                        .textStyle(.titlePlace)
                        .accessibilityAddTraits(.isHeader)
                    Text(.routesNoneText)
                        .textStyle(.bodyText)
                        .foregroundStyle(.textSub)
                }
                .multilineTextAlignment(.center)
                VStack(spacing: Space.m) {
                    Button(.routesOtherTime, action: pickTime)
                        .buttonStyle(.main)
                    Button(.routesChange, action: change)
                        .buttonStyle(.quiet)
                }
                .frame(maxWidth: 480)
            }
            .padding(Space.xxl)
            .frame(maxWidth: .infinity)
        }
        .defaultScrollAnchor(.center, for: .alignment)
        .scrollBounceBehavior(.basedOnSize)
    }
}
