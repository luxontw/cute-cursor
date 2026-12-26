import AppKit
// swift tools/icon.swift in.svg out.iconset
let image = NSImage(contentsOfFile: CommandLine.arguments[1])!, out = CommandLine.arguments[2]
try! FileManager.default.createDirectory(atPath: out, withIntermediateDirectories: true)
for s in [16, 32, 128, 256, 512] { for k in [1, 2] {
    let r = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: s * k, pixelsHigh: s * k, bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
    NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: r)
    image.draw(in: NSRect(x: 0, y: 0, width: s * k, height: s * k))
    try! r.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: "\(out)/icon_\(s)x\(s)\(k == 2 ? "@2x" : "").png"))
} }
