#if DEBUG
    import LoopiCore
    import LoopiDesign
    import LoopiStore
    import SwiftUI

    /// Every component of the design system on one screen, to compare with the
    /// page "Design system" in Figma. Start the app with `-DesignGallery YES`;
    /// `-Greyscale YES` shows it, or the app, as someone who sees no colours does.
    struct DesignGallery: View {
        static let isWanted = UserDefaults.standard.bool(forKey: "DesignGallery")
        static let isGreyscale = UserDefaults.standard.bool(forKey: "Greyscale")

        @State private var filter = 0
        @State private var progress = 0.64
        @State private var theme = Theme.automatic
        @State private var page = "Map"

        var body: some View {
            ScrollView {
                VStack(alignment: .leading, spacing: Space.xl) {
                    Text(verbatim: "loopi").textStyle(.wordmark)
                    texts
                    rides
                    journeys
                    liveTrip
                    vehicles
                    markers
                    statuses
                    buttons
                    choice
                    Orb(.bookmarkSimpleFill)
                        .frame(maxWidth: .infinity)
                    BusOrb(diameter: 202)
                        .frame(maxWidth: .infinity)
                    icons
                }
                .padding(Space.l)
            }
            .background {
                AuraBackground(UserDefaults.standard.bool(forKey: "GetOff") ? .getOff : .calm)
            }
            .grayscale(Self.isGreyscale ? 1 : 0)
        }

        private var texts: some View {
            VStack(alignment: .leading, spacing: Space.s) {
                Text(verbatim: "3 min").textStyle(.minutesLarge)
                Text(verbatim: "Следваща спирка").textStyle(.titleLarge)
                Text(verbatim: "Морська градина").textStyle(.headingBold)
                Text(verbatim: "Наступна зупинка: Приморський парк. Straßenbahn über Möhringen.")
                    .textStyle(.bodyText)
                    .foregroundStyle(.textSub)
            }
        }

        /// What only a running trip shows.
        private var liveTrip: some View {
            VStack(alignment: .leading, spacing: Space.m) {
                PillSwitch(["Map", "Stops"], chosen: $page, on: .clear) { Text(verbatim: $0) }
                HStack(spacing: Space.l) {
                    HappyBus(diameter: 52)
                    VehicleBall(.bus, isLive: true, diameter: 36)
                    VehicleBall(.tram, isLive: false, diameter: 36)
                    TripRail(.bus, isLive: true, bottom: 112, stops: [150, 200])
                        .frame(height: 240)
                    TripRail(.tram, isLive: false, bottom: 112, stops: [150, 200])
                        .frame(height: 240)
                }
                BusOrb(diameter: 160, isHappy: true)
            }
        }

        /// Walk, a live ride, a wait and a ride by the timetable.
        private var journeys: some View {
            VStack(alignment: .leading, spacing: Space.m) {
                JourneyBar(SampleJourney.journey, isLarge: true)
                JourneyBar(SampleJourney.journey)
                HStack(alignment: .top, spacing: Space.xl) {
                    JourneyRail(.bus, isLive: true, count: 3).frame(height: 180)
                    JourneyRail(.tram, isLive: false, count: 3).frame(height: 180)
                    WalkDots(axis: .vertical).frame(width: 5, height: 180)
                }
            }
        }

        private func rail(isLive: Bool) -> some View {
            let coming = LineRail.Vehicle(next: 2, isLive: isLive)
            return LineRail(
                stops: [30, 90, 150, 210, 270], boarding: 3,
                vehicles: [coming, .init(next: 4, isLive: isLive)], coming: coming
            )
            .frame(height: 300, alignment: .top)
        }

        private var rides: some View {
            VStack(spacing: Space.l) {
                RideBar(progress: progress, stops: [0.5, 0.75, 1], isLive: true)
                RideBar(progress: progress, isLive: false)
                HStack(spacing: Space.xxl) {
                    rail(isLive: true)
                    rail(isLive: false)
                }
                Button {
                    progress = progress > 0.9 ? 0 : progress + 0.12
                } label: {
                    Text(verbatim: "Drive on")
                }
                .buttonStyle(.quiet)
            }
            .padding(Space.l)
            .glassCard()
        }

        private var vehicles: some View {
            VStack(alignment: .leading, spacing: Space.l) {
                ForEach([true, false], id: \.self) { isLive in
                    HStack(spacing: Space.m) {
                        VehicleOrb(.bus, isLive: isLive, diameter: 96)
                        VehicleOrb(.trolleybus, isLive: isLive, diameter: 60)
                        VehicleOrb(.tram, isLive: isLive, diameter: 60)
                        VehicleOrb(.metro, isLive: isLive, diameter: 60)
                    }
                }
            }
            .frame(maxWidth: .infinity)
        }

        /// What stands on the map.
        private var markers: some View {
            VStack(spacing: Space.xl) {
                HStack(spacing: Space.xl) {
                    LiveVehicleMarker(.bus, line: "17")
                    LiveVehicleMarker(.trolleybus, line: "9")
                    LiveVehicleMarker(.tram, line: "409")
                    LiveVehicleMarker(.metro, line: "M3")
                    LiveVehicleDot()
                }
                HStack(spacing: Space.xl) {
                    StopMarker(.near)
                    StopMarker(.far)
                    RiderMarker()
                    MapName("Морска градина")
                }
                HStack(spacing: Space.xl) {
                    StartMarker()
                    FinishMarker()
                    PickMarker()
                }
            }
            .padding(.vertical, Space.xl)
            .frame(maxWidth: .infinity)
            .background(.mapLand, in: .rect(cornerRadius: Radius.card))
        }

        private var statuses: some View {
            VStack(alignment: .leading, spacing: Space.m) {
                HStack {
                    LineNumber("17")
                    LineNumber("М3")
                    LineNumber("409", on: .bus)
                }
                StatusLabel(.live, Text(verbatim: "Live"))
                StatusLabel(.late, Text(verbatim: "4 min late"))
                StatusLabel(.estimated, Text(verbatim: "Estimated"))
                StatusLabel(.timetable, Text(verbatim: "Timetable"))
                StatusLabel(.noLiveData, Text(verbatim: "No live data"))
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(Space.l)
            .glassCard()
        }

        private var buttons: some View {
            VStack(spacing: Space.l) {
                Button {
                } label: {
                    Text(verbatim: "Continue")
                }
                .buttonStyle(.main)
                .controlSize(.large)
                Button {
                } label: {
                    Text(verbatim: "Continue")
                }
                .buttonStyle(.quiet)
                .controlSize(.large)
                Button {
                } label: {
                    Text(verbatim: "Continue")
                }
                .buttonStyle(.main)
                .disabled(true)
                ChipRow {
                    ForEach(0..<3) { index in
                        Button {
                            filter = index
                        } label: {
                            Text(verbatim: ["Fastest", "Less walk", "Bus"][index])
                        }
                        .buttonStyle(.chip(isSelected: filter == index))
                    }
                }
                HStack(spacing: Space.l) {
                    round(.caretLeft, .clear)
                    round(.user, .clear)
                    round(.crosshair, .sheet)
                }
            }
        }

        private var choice: some View {
            ChoiceCard(
                Theme.allCases, chosen: theme, choose: { theme = $0 },
                row: { Text($0.title).textStyle(.bodySemiBold) })
        }

        private func round(_ icon: Icon, _ glass: AuraGlass) -> some View {
            Button {
            } label: {
                Label {
                    Text(verbatim: icon.rawValue)
                } icon: {
                    IconView(icon, size: 22)
                }
            }
            .buttonStyle(.round(on: glass))
        }

        private var icons: some View {
            LazyVGrid(columns: [GridItem(.adaptive(minimum: 44))], spacing: Space.m) {
                ForEach(Icon.allCases, id: \.self) { IconView($0) }
            }
            .padding(Space.l)
            .glassCard()
        }
    }
#endif
