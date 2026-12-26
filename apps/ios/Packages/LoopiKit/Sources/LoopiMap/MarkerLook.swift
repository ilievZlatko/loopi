import SwiftUI

/// What the pictures of the markers depend on, besides what they show.
struct MarkerLook: Equatable {
    var scheme: ColorScheme
    var textSize: DynamicTypeSize
    var displayScale: CGFloat
}
