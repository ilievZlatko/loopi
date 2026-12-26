import LoopiDesign
import SwiftUI

extension Image {
    /// A letter as a picture, for the toolbar: there the system gives a circle,
    /// and on iPhone Duo a place under the camera, only to pictures.
    @MainActor
    init?(letter: String, scale: CGFloat, weight: LegibilityWeight?) {
        let renderer = ImageRenderer(
            content: Text(verbatim: letter)
                .textStyle(.rowBold)
                .lineLimit(1)
                .fixedSize()
                .environment(\.dynamicTypeSize, .large)
                .environment(\.legibilityWeight, weight))
        renderer.scale = scale
        guard let picture = renderer.uiImage else { return nil }
        self.init(uiImage: picture.withRenderingMode(.alwaysTemplate))
    }
}
