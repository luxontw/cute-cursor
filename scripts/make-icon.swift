// Makes Resources/AppIcon/AppIcon.icns and AppIcon.png from Resources/AppIcon/icon.svg.
// usage: xcrun swift scripts/make-icon.swift   (only needed after changing the icon; the results are in git)
import AppKit

let folder = URL(fileURLWithPath: #filePath).deletingLastPathComponent().deletingLastPathComponent().appendingPathComponent("Resources/AppIcon")
let set = FileManager.default.temporaryDirectory.appendingPathComponent("\(UUID().uuidString).iconset")
guard let image = NSImage(contentsOf: folder.appendingPathComponent("icon.svg")) else { fatalError("could not read icon.svg") }

func png(_ size: Int) -> Data {
    let r = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: size, pixelsHigh: size, bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true,
                             isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
    NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: r)
    image.draw(in: NSRect(x: 0, y: 0, width: size, height: size))
    return r.representation(using: .png, properties: [:])!
}
try FileManager.default.createDirectory(at: set, withIntermediateDirectories: true)
for s in [16, 32, 128, 256, 512] {
    try png(s).write(to: set.appendingPathComponent("icon_\(s)x\(s).png"))
    try png(s * 2).write(to: set.appendingPathComponent("icon_\(s)x\(s)@2x.png"))
}
try png(512).write(to: folder.appendingPathComponent("AppIcon.png"))
let tool = try Process.run(URL(fileURLWithPath: "/usr/bin/iconutil"), arguments: ["-c", "icns", set.path, "-o", folder.appendingPathComponent("AppIcon.icns").path])
tool.waitUntilExit()
try FileManager.default.removeItem(at: set)
exit(tool.terminationStatus)
