// swift-tools-version: 6.0
// Only for `make generate`: a package of its own, so that the app never fetches
// or builds the generator.
import PackageDescription

let package = Package(
    name: "Tools",
    platforms: [.macOS(.v15)],
    dependencies: [
        .package(url: "https://github.com/apple/swift-openapi-generator", exact: "1.14.4")
    ]
)
