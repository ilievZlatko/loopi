#if os(iOS)
    import LoopiCore
    import SwiftUI

    /// Loopi's map. Nobody outside this module knows what draws it.
    ///
    /// The licences of its data ask for a credit wherever it shows, and MapLibre's
    /// own is off: the screen has to show one.
    public struct TransitMap: View {
        private let center: Coordinate
        private let language: Language
        @Binding private var status: MapStatus

        @Environment(\.colorScheme) private var scheme
        @ScaledMetric(relativeTo: .caption) private var textScale: CGFloat = 1

        /// - Parameter center: where the map opens. It goes there again when this changes.
        public init(around center: Coordinate, in language: Language, status: Binding<MapStatus>) {
            self.center = center
            self.language = language
            _status = status
        }

        public var body: some View {
            MapLibreMap(
                center: center,
                style: MapStyle(scheme: scheme, language: language, textScale: textScale),
                status: $status
            )
            .ignoresSafeArea()
        }
    }
#endif
