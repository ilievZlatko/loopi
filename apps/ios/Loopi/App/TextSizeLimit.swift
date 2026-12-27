import SwiftUI

extension View {
    /// Text up to twice its usual size: the layouts are made for that. A sheet or
    /// a cover doesn't take the limit over from the screen under it, so each needs
    /// its own.
    func limitedTextSize() -> some View {
        dynamicTypeSize(...DynamicTypeSize.accessibility2)
    }
}
