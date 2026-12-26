import AppKit
import IOSurface

/// The sleeping cat repeats a 3.6 s loop exactly. One pass is recorded while it is shown,
/// then Core Animation plays it from a single texture and the app stops computing until something happens.
struct Loop {
    static let frames = 216, rate = 60.0, duration = Double(frames) / rate
    let surface: IOSurface
    let rect: CGRect // engine coordinates
    let cells: [CGRect] // unit coordinates in the texture, origin at the bottom
    let key: String
}

final class Recorder {
    private struct Shot { let box: (x0: Int, y0: Int, x1: Int, y1: Int); let pixels: [UInt32] }
    private var shots: [Shot] = []
    private var origin = CGRect.zero
    let key: String
    var full: Bool { shots.count == Loop.frames }

    init(key: String) { self.key = key }

    func add(_ surface: IOSurface, dirty: [Int], rect: CGRect) {
        origin = rect
        let w = max(0, dirty[2] - dirty[0]), h = max(0, dirty[3] - dirty[1])
        surface.lock(options: .readOnly, seed: nil)
        let pixels = [UInt32](unsafeUninitializedCapacity: w * h) { out, n in
            for y in 0..<h { memcpy(out.baseAddress! + y * w, surface.baseAddress + (dirty[1] + y) * surface.bytesPerRow + dirty[0] * 4, w * 4) }
            n = w * h
        }
        surface.unlock(options: .readOnly, seed: nil)
        shots.append(Shot(box: (dirty[0], dirty[1], dirty[2], dirty[3]), pixels: pixels))
    }

    func finish(dpr: CGFloat, colors: CGColorSpace) -> Loop? {
        // Whole points, so that the crop lands on the same pixels as the live picture.
        let d = Int(dpr)
        let x0 = shots.map(\.box.x0).min()! / d * d, y0 = shots.map(\.box.y0).min()! / d * d
        let w = (shots.map(\.box.x1).max()! - x0 + d - 1) / d * d, h = (shots.map(\.box.y1).max()! - y0 + d - 1) / d * d
        let cols = max(1, min(Loop.frames, Int((Double(Loop.frames * h) / Double(w)).squareRoot()))), rows = (Loop.frames + cols - 1) / cols
        let W = cols * w, H = rows * h
        guard w > 0, h > 0, W <= 16384, H <= 16384,
              let s = IOSurface(properties: [.width: W, .height: H, .bytesPerElement: 4, .pixelFormat: 0x4247_5241 as UInt32]) else { return nil }
        if let p = colors.copyPropertyList() { IOSurfaceSetValue(unsafeBitCast(s, to: IOSurfaceRef.self), kIOSurfaceColorSpace, p) }
        s.lock(options: [], seed: nil)
        var cells: [CGRect] = []
        for (i, shot) in shots.enumerated() {
            let cx = i % cols * w, cy = i / cols * h, bw = shot.box.x1 - shot.box.x0
            shot.pixels.withUnsafeBufferPointer { p in
                for y in 0..<(shot.box.y1 - shot.box.y0) {
                    memcpy(s.baseAddress + (cy + shot.box.y0 - y0 + y) * s.bytesPerRow + (cx + shot.box.x0 - x0) * 4, p.baseAddress! + y * bw, bw * 4)
                }
            }
            cells.append(CGRect(x: Double(cx) / Double(W), y: 1 - Double(cy + h) / Double(H), width: Double(w) / Double(W), height: Double(h) / Double(H)))
        }
        s.unlock(options: [], seed: nil)
        return Loop(surface: s, rect: CGRect(x: origin.minX + CGFloat(x0) / dpr, y: origin.minY + CGFloat(y0) / dpr, width: CGFloat(w) / dpr, height: CGFloat(h) / dpr), cells: cells, key: key)
    }
}
