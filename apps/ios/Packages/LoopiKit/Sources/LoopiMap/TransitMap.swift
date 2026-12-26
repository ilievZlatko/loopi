#if os(iOS)
    import LoopiCore
    import SwiftUI

    /// Loopi's map with its stops, its live vehicles and the rider. Nobody outside
    /// this module knows what draws it.
    ///
    /// The licences of its data ask for a credit wherever it shows, and MapLibre's
    /// own is off: the screen has to show one.
    public struct TransitMap: View {
        private let focus: MapFocus
        private let language: Language
        private let markers: MapMarkers
        private let speech: MapSpeech
        private let actions: MapActions
        @Binding private var status: MapStatus

        @Environment(\.colorScheme) private var scheme
        @Environment(\.dynamicTypeSize) private var textSize
        @Environment(\.displayScale) private var displayScale
        @ScaledMetric(relativeTo: .caption) private var textScale: CGFloat = 1

        /// - Parameters:
        ///   - focus: where the map opens. It goes to each new one.
        ///   - choose: the rider tapped a marker, or a place without one.
        ///   - move: the map stands still somewhere else.
        public init(
            focus: MapFocus, in language: Language, markers: MapMarkers, speech: MapSpeech,
            status: Binding<MapStatus>, choose: @escaping (MapMarker?) -> Void,
            move: @escaping (MapSight) -> Void
        ) {
            self.focus = focus
            self.language = language
            self.markers = markers
            self.speech = speech
            actions = MapActions(choose: choose, move: move)
            _status = status
        }

        public var body: some View {
            GeometryReader { screen in
                MapLibreMap(
                    focus: focus,
                    markers: markers,
                    speech: speech,
                    style: MapStyle(scheme: scheme, language: language, textScale: textScale),
                    look: MarkerLook(
                        scheme: scheme, textSize: textSize, displayScale: displayScale),
                    covered: screen.safeAreaInsets,
                    actions: actions,
                    status: $status
                )
                .ignoresSafeArea()
            }
        }
    }
#endif
