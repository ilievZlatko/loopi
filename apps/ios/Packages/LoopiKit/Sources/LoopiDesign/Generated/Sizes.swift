// Generated from design/ by scripts/swift-design.mjs. Do not edit; run: make generate

import CoreGraphics

public enum Space {
    public static let xs: CGFloat = 4
    public static let s: CGFloat = 8
    public static let m: CGFloat = 12
    public static let l: CGFloat = 16
    public static let xl: CGFloat = 24
    public static let xxl: CGFloat = 32
}

public enum Radius {
    public static let stop: CGFloat = 13
    public static let line: CGFloat = 16
    public static let card: CGFloat = 30
    public static let dock: CGFloat = 34
    public static let sheet: CGFloat = 36
    public static let screen: CGFloat = 44
    public static let pill: CGFloat = 999
}

public enum Size {
    public static let tap: CGFloat = 44
    public static let round: CGFloat = 48
    public static let button: CGFloat = 58
    public static let dock: CGFloat = 68
}

public enum Blur {
    public static let glass: CGFloat = 24
    public static let glow: CGFloat = 170
}

extension AuraShadow {
    static let glass = AuraShadow(y: 8, blur: 24, color: AuraColor(light: 0x291C5424, dark: 0x291C5424))
    static let card = AuraShadow(y: 8, blur: 24, color: AuraColor(light: 0x291C5424, dark: 0x291C5424))
    static let dock = AuraShadow(y: 8, blur: 24, color: AuraColor(light: 0x2A1C5529, dark: 0x2A1C5529))
    static let orb = AuraShadow(y: 10, blur: 26, color: AuraColor(light: 0x291C5429, dark: 0x291C5429))
    static let bus = AuraShadow(y: 6, blur: 16, color: AuraColor(light: 0x291C5438, dark: 0x291C5438))
    static let stop = AuraShadow(y: 5, blur: 12, color: AuraColor(light: 0x2A1C5547, dark: 0x2A1C5547))
    static let stopFar = AuraShadow(y: 3, blur: 8, color: AuraColor(light: 0x2A1C5533, dark: 0x2A1C5533))
}
