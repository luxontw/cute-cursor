import AppKit

guard let engine = Engine() else { fatalError("Cat engine could not be loaded") }

/// `CuteCursor --sheet out.png [--yaw degrees] [--scale n]` renders eight frames of every clip, without opening any window.
/// With `--reference` the original JavaScript draws instead of the native kernels, for comparison.
func option(_ name: String, _ fallback: Double) -> Double {
    guard let i = CommandLine.arguments.firstIndex(of: name), CommandLine.arguments.count > i + 1 else { return fallback }
    return Double(CommandLine.arguments[i + 1]) ?? fallback
}
if let i = CommandLine.arguments.firstIndex(of: "--sheet"), CommandLine.arguments.count > i + 1 {
    let names = engine.call("clips")!.toArray() as! [String], scale = option("--scale", 1), yaw = option("--yaw", -45) * .pi / 180, cell = 150 * scale, cols = 8
    let g = CGContext(data: nil, width: Int(cell * 2) * cols, height: Int(cell * 2) * names.count, bitsPerComponent: 8, bytesPerRow: 0,
                      space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
    g.setFillColor(CGColor(srgbRed: 0.918, green: 0.918, blue: 0.918, alpha: 1))
    g.fill(CGRect(x: 0, y: 0, width: g.width, height: g.height))
    var paint = 0.0
    for (row, name) in names.enumerated() {
        for col in 0..<cols {
            engine.call("still", name, Double(col) / Double(cols), yaw, scale, cell / 2, cell * 0.8, cell - 1, cell - 1)
            let t = ProcessInfo.processInfo.systemUptime
            _ = engine.paint()
            let image = engine.image(3)!
            paint += ProcessInfo.processInfo.systemUptime - t
            g.draw(image, in: CGRect(x: cell * 2 * Double(col), y: Double(g.height) - cell * 2 * Double(row + 1), width: cell * 2, height: cell * 2))
        }
    }
    let png = NSBitmapImageRep(cgImage: g.makeImage()!).representation(using: .png, properties: [:])!
    try! png.write(to: URL(fileURLWithPath: CommandLine.arguments[i + 1]))
    print(names.joined(separator: " "), "paint ms:", paint * 1000 / Double(names.count * cols))
    exit(0)
}

let app = NSApplication.shared
let delegate = App(engine: engine)
app.delegate = delegate
app.setActivationPolicy(.accessory)
app.run()
