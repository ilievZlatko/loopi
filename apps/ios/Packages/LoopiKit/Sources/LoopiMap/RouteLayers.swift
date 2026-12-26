#if os(iOS)
    import LoopiCore
    import LoopiDesign
    @preconcurrency import MapLibre
    import SwiftUI

    /// The coral way of a line, under every marker.
    @MainActor final class RouteLayers {
        private let source = MLNShapeSource(identifier: "loopi-route", shape: nil)
        private let scheme: ColorScheme

        init(in style: MLNStyle, scheme: ColorScheme) {
            self.scheme = scheme
            style.addSource(source)
            // On light streets coral alone is too pale.
            if scheme == .light {
                style.addLayer(line("loopi-route-edge", .rideOn, near: 13, far: 8))
            }
            style.addLayer(line("loopi-route", .rideFill, near: 10, far: 5))
        }

        func show(_ path: RoutePath?) {
            guard let path, path.points.count > 1 else {
                source.shape = nil
                return
            }
            var points = path.points.map(\.forMapLibre)
            source.shape = MLNPolylineFeature(coordinates: &points, count: UInt(points.count))
        }

        /// The stops on the way, as dots inside the line.
        func dots(_ name: String, _ stops: MLNShapeSource) -> MLNCircleStyleLayer {
            let layer = MLNCircleStyleLayer(identifier: name, source: stops)
            layer.circleColor = NSExpression(forConstantValue: color(.rideOn))
            layer.circleRadius = growing(from: 1.5, to: 3.5)
            return layer
        }

        private func line(_ name: String, _ ink: AuraColor, near: Double, far: Double)
            -> MLNLineStyleLayer
        {
            let layer = MLNLineStyleLayer(identifier: name, source: source)
            layer.lineColor = NSExpression(forConstantValue: color(ink))
            layer.lineWidth = growing(from: far, to: near)
            layer.lineCap = NSExpression(forConstantValue: "round")
            layer.lineJoin = NSExpression(forConstantValue: "round")
            return layer
        }

        private func color(_ color: AuraColor) -> UIColor {
            UIColor(color.color(in: scheme))
        }

        private func growing(from far: Double, to near: Double) -> NSExpression {
            NSExpression(
                forMLNInterpolating: .zoomLevelVariable, curveType: .linear, parameters: nil,
                stops: NSExpression(forConstantValue: [11: far, 15: near]))
        }
    }
#endif
