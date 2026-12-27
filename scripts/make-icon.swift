// Makes Resources/AppIcon/AppIcon.icns and AppIcon.png from Resources/AppIcon/icon.svg.
// usage: xcrun swift scripts/make-icon.swift   (only needed after changing the icon; the results are in git)
import AppKit

let folder = URL(fileURLWithPath: #filePath).deletingLastPathComponent().deletingLastPathComponent().appendingPathComponent("Resources/AppIcon")
let set = FileManager.default.temporaryDirectory.appendingPathComponent("\(UUID().uuidString).iconset")
guard let image = NSImage(contentsOf: folder.appendingPathComponent("icon.svg")) else { fatalError("could not read icon.svg") }

/// `shadow` keeps the white icon visible on a white page; the app itself goes without, as macOS shows it on its own background.
func png(_ size: Int, shadow: Bool = false) -> Data {
    let r = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: size, pixelsHigh: size, bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true,
                             isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
    NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: r)
    if shadow {
        let s = NSShadow(), unit = CGFloat(size) / 512
        s.shadowColor = NSColor.black.withAlphaComponent(0.28)
        s.shadowBlurRadius = 22 * unit
        s.shadowOffset = NSSize(width: 0, height: -6 * unit)
        s.set()
    }
    image.draw(in: NSRect(x: 0, y: 0, width: size, height: size))
    return r.representation(using: .png, properties: [:])!
}
try FileManager.default.createDirectory(at: set, withIntermediateDirectories: true)
for s in [16, 32, 128, 256, 512] {
    try png(s).write(to: set.appendingPathComponent("icon_\(s)x\(s).png"))
    try png(s * 2).write(to: set.appendingPathComponent("icon_\(s)x\(s)@2x.png"))
}
// The picture in the README.
try png(512, shadow: true).write(to: folder.appendingPathComponent("AppIcon.png"))
let tool = try Process.run(URL(fileURLWithPath: "/usr/bin/iconutil"), arguments: ["-c", "icns", set.path, "-o", folder.appendingPathComponent("AppIcon.icns").path])
tool.waitUntilExit()
try FileManager.default.removeItem(at: set)
exit(tool.terminationStatus)
