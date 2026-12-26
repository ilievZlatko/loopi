// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "LoopiKit",
    // macOS only so that `swift test` runs without a simulator.
    platforms: [.iOS(.v18), .watchOS(.v11), .macOS(.v15)],
    products: [
        .library(name: "LoopiCore", targets: ["LoopiCore"]),
        .library(name: "LoopiAPI", targets: ["LoopiAPI"]),
        .library(name: "LoopiDesign", targets: ["LoopiDesign"]),
        .library(name: "LoopiStore", targets: ["LoopiStore"]),
        .library(name: "LoopiMap", targets: ["LoopiMap"]),
    ],
    dependencies: [
        .package(url: "https://github.com/apple/swift-openapi-runtime", from: "1.13.4"),
        .package(url: "https://github.com/apple/swift-openapi-urlsession", from: "1.4.0"),
        .package(
            url: "https://github.com/maplibre/maplibre-gl-native-distribution", from: "7.1.0"),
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
        // How Loopi looks: Aura's colours, texts, icons and components.
        .target(
            name: "LoopiDesign",
            dependencies: ["LoopiCore"],
            resources: [
                .process("Generated/Icons.xcassets"), .process("Generated/Phosphor-MIT.txt"),
                .process("Fonts"),
            ]),
        // What stays on the phone: the rider's choices.
        .target(name: "LoopiStore", dependencies: ["LoopiCore"]),
        // The map: MapLibre with Loopi's style. Nothing outside knows MapLibre.
        .target(
            name: "LoopiMap",
            dependencies: [
                "LoopiCore", "LoopiDesign",
                .product(
                    name: "MapLibre", package: "maplibre-gl-native-distribution",
                    condition: .when(platforms: [.iOS])),
            ],
            resources: [.process("Generated/style.json")]),
        .testTarget(name: "LoopiCoreTests", dependencies: ["LoopiCore"]),
        .testTarget(name: "LoopiAPITests", dependencies: ["LoopiAPI"]),
        .testTarget(name: "LoopiDesignTests", dependencies: ["LoopiDesign"]),
        .testTarget(name: "LoopiStoreTests", dependencies: ["LoopiStore"]),
        .testTarget(name: "LoopiMapTests", dependencies: ["LoopiMap"]),
    ]
)
