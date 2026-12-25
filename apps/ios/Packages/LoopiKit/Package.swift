// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "LoopiKit",
    // macOS only so that `swift test` runs without a simulator.
    platforms: [.iOS(.v18), .watchOS(.v11), .macOS(.v15)],
    products: [
        .library(name: "LoopiCore", targets: ["LoopiCore"]),
        .library(name: "LoopiAPI", targets: ["LoopiAPI"]),
    ],
    dependencies: [
        .package(url: "https://github.com/apple/swift-openapi-runtime", from: "1.13.4"),
        .package(url: "https://github.com/apple/swift-openapi-urlsession", from: "1.4.0"),
    ],
    targets: [
        // Models and rules. No UI, no network, nothing only Apple has.
        .target(name: "LoopiCore"),
        // Our API: the generated client, and its answers as LoopiCore's models.
        .target(
            name: "LoopiAPI",
            dependencies: [
                "LoopiCore",
                .product(name: "OpenAPIRuntime", package: "swift-openapi-runtime"),
                .product(name: "OpenAPIURLSession", package: "swift-openapi-urlsession"),
            ]
        ),
        .testTarget(name: "LoopiCoreTests", dependencies: ["LoopiCore"]),
        .testTarget(name: "LoopiAPITests", dependencies: ["LoopiAPI"]),
    ]
)
