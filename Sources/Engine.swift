import AppKit
import IOSurface
import JavaScriptCore

/// One picture produced by a frame: ripples, pointer dot, yarn or cat.
struct Surface {
    let id: Int
    let z: CGFloat
    /// Points, y down, in engine coordinates.
    let rect: CGRect
    /// nil when nothing changed since the last frame.
    let content: IOSurface?
}

/// Three bitmaps in memory shared with the window server, used in turn, so that no frame has to be copied.
private final class Canvas {
    let width: Int, height: Int
    private let buffers: [(IOSurface, CGContext)]
    /// Pixels painted last time in each buffer, x0 y0 x1 y1: only these need clearing.
    private var dirty = [[Int32]](repeating: [0, 0, 0, 0], count: 3)
    private var turn = 0

    init?(width: Int, height: Int, space: CGColorSpace) {
        self.width = width
        self.height = height
        buffers = (0..<3).compactMap { _ in
            guard let s = IOSurface(properties: [.width: width, .height: height, .bytesPerElement: 4, .pixelFormat: 0x4247_5241 as UInt32]),
                  let g = CGContext(data: s.baseAddress, width: width, height: height, bitsPerComponent: 8, bytesPerRow: s.bytesPerRow, space: space,
                                    bitmapInfo: CGImageAlphaInfo.premultipliedFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue) else { return nil }
            if let profile = space.copyPropertyList() { IOSurfaceSetValue(unsafeBitCast(s, to: IOSurfaceRef.self), kIOSurfaceColorSpace, profile) }
            return (s, g)
        }
        if buffers.count < 3 { return nil }
    }

    func paint(_ body: (CGContext, UnsafeMutablePointer<Int32>) -> Void) -> IOSurface {
        turn = (turn + 1) % 3
        let (s, g) = buffers[turn]
        s.lock(options: [], seed: nil)
        let old = dirty[turn].map(Int.init)
        for y in stride(from: old[1], to: old[3], by: 1) { memset(s.baseAddress + y * s.bytesPerRow + old[0] * 4, 0, max(0, old[2] - old[0]) * 4) }
        dirty[turn] = [Int32(width), Int32(height), 0, 0]
        dirty[turn].withUnsafeMutableBufferPointer { body(g, $0.baseAddress!) }
        g.flush()
        s.unlock(options: [], seed: nil)
        return s
    }
    var image: CGImage? { buffers[turn].1.makeImage() }
    var painted: [Int] { dirty[turn].map(Int.init) }
}

/// Runs the cat's JavaScript engine and paints its command buffer with Core Graphics.
final class Engine {
    let js: JSContext
    let host: JSValue
    private let frameFn: JSValue
    private let metaValue: JSValue
    private var canvases: [Int: Canvas] = [:]
    let space = CGColorSpace(name: CGColorSpace.sRGB)!
    private let rim = CGColor(srgbRed: 65 / 255, green: 65 / 255, blue: 65 / 255, alpha: 1)
    var dpr: CGFloat = 2

    init?() {
        guard let js = JSContext() else { return nil }
        js.exceptionHandler = { _, e in NSLog("CuteCursor JS: %@", e?.toString() ?? "?") }
        if !CommandLine.arguments.contains("--reference") { Self.addKernels(to: js) }
        for name in ["engine", "host"] {
            guard let url = Bundle.main.url(forResource: name, withExtension: "js"),
                  let source = try? String(contentsOf: url, encoding: .utf8) else { return nil }
            js.evaluateScript(source, withSourceURL: url)
        }
        guard let host = js.evaluateScript("Host"), host.isObject,
              let frame = js.evaluateScript("(dt, now) => Host.frame(dt, now)"),
              let meta = host.forProperty("meta") else { return nil }
        self.js = js
        self.host = host
        frameFn = frame
        metaValue = meta
    }

    /// Gives the rig native versions of its hot loops, working on shared memory.
    private static func addKernels(to js: JSContext) {
        let ctx = js.jsGlobalContextRef
        guard let array = JSObjectMakeTypedArrayWithBytesNoCopy(ctx, kJSTypedArrayTypeFloat64Array, cat_pool(), Int(CAT_POOL) * 8, nil, nil, nil),
              let pool = JSValue(jsValueRef: array, in: js), let native = JSValue(newObjectIn: js) else { return }
        let shadow = JSObjectMakeFunctionWithCallback(ctx, nil) { ctx, _, _, _, _, _ in cat_shadow_prepare(); return JSValueMakeUndefined(ctx) }
        let body = JSObjectMakeFunctionWithCallback(ctx, nil) { ctx, _, _, _, _, _ in cat_body_prepare(); return JSValueMakeUndefined(ctx) }
        native.setValue(pool, forProperty: "pool")
        native.setValue(pool.invokeMethod("subarray", withArguments: [24 * 150]), forProperty: "params")
        native.setValue(0, forProperty: "at")
        native.setValue(JSValue(jsValueRef: shadow, in: js), forProperty: "shadow")
        native.setValue(JSValue(jsValueRef: body, in: js), forProperty: "body")
        js.setObject(native, forKeyedSubscript: "CatNative" as NSString)
    }

    @discardableResult
    func call(_ name: String, _ args: Any...) -> JSValue? { host.invokeMethod(name, withArguments: args) }

    /// Advances the simulation. `calm` means the cat sleeps and a lower frame rate is enough.
    func frame(dt: Double, now: Double) -> (surfaces: [Surface], calm: Bool) {
        let calm = frameFn.call(withArguments: [dt, now])?.toInt32() == 1
        return (paint(), calm)
    }

    func paint() -> [Surface] {
        let ctx = js.jsGlobalContextRef
        guard let buffer = host.forProperty("buffer"),
              let mp = JSObjectGetTypedArrayBytesPtr(ctx, metaValue.jsValueRef, nil),
              let bp = JSObjectGetTypedArrayBytesPtr(ctx, buffer.jsValueRef, nil) else { return [] }
        let meta = mp.assumingMemoryBound(to: Double.self)
        let cmds = bp.assumingMemoryBound(to: Float.self)
        return (0..<Int(meta[0])).map { i in
            let m = meta + 1 + i * 9
            let x = m[2].rounded(.down), y = m[3].rounded(.down)
            let rect = CGRect(x: x, y: y, width: (m[4] - m[2]).rounded(.up) + 1, height: (m[5] - m[3]).rounded(.up) + 1)
            let content = m[1] == 1 ? draw(Int(m[0]), rect, cmds, Int(m[6]), Int(m[7])) : nil
            return Surface(id: Int(m[0]), z: m[8], rect: rect, content: content)
        }
    }

    private func draw(_ id: Int, _ rect: CGRect, _ p: UnsafePointer<Float>, _ start: Int, _ end: Int) -> IOSurface? {
        let w = Int((rect.width * dpr).rounded(.up)), h = Int((rect.height * dpr).rounded(.up))
        guard w > 0, h > 0, w < 8192, h < 8192 else { return nil }
        if canvases[id]?.width != w || canvases[id]?.height != h { canvases[id] = Canvas(width: w, height: h, space: space) }
        return canvases[id]?.paint { run(p, start, end, on: $0, dirty: $1, height: h, rect: rect) }
    }

    /// The last picture of a surface, for the snapshot tool.
    func image(_ id: Int) -> CGImage? { canvases[id]?.image }
    /// The pixels it covers: x0 y0 x1 y1.
    func painted(_ id: Int) -> [Int] { canvases[id]?.painted ?? [0, 0, 0, 0] }

    private func run(_ p: UnsafePointer<Float>, _ start: Int, _ end: Int, on g: CGContext, dirty: UnsafeMutablePointer<Int32>, height h: Int, rect: CGRect) {
        g.saveGState()
        g.translateBy(x: 0, y: CGFloat(h))
        g.scaleBy(x: dpr, y: -dpr)
        g.translateBy(x: -rect.minX, y: -rect.minY)
        var path = CGMutablePath()
        var depth = 0
        var i = start
        @inline(__always) func pt(_ o: Int) -> CGPoint { CGPoint(x: CGFloat(p[i + o]), y: CGFloat(p[i + o + 1])) }
        func color(_ o: Int) -> CGColor {
            CGColor(colorSpace: space, components: [CGFloat(p[i + o]), CGFloat(p[i + o + 1]), CGFloat(p[i + o + 2]), CGFloat(p[i + o + 3])])!
        }
        func touch(_ r: CGRect, _ pad: CGFloat) {
            guard !r.isNull else { return }
            func at(_ v: CGFloat, _ most: Int) -> Int32 { Int32(min(max(v * dpr, 0), CGFloat(most))) }
            dirty[0] = min(dirty[0], at(r.minX - rect.minX - pad, g.width)); dirty[1] = min(dirty[1], at(r.minY - rect.minY - pad, g.height))
            dirty[2] = max(dirty[2], at(r.maxX - rect.minX + pad + 1, g.width)); dirty[3] = max(dirty[3], at(r.maxY - rect.minY + pad + 1, g.height))
        }
        while i < end {
            switch Int(p[i]) {
            case 1: path.move(to: pt(1)); i += 3
            case 2: path.addLine(to: pt(1)); i += 3
            case 3: path.addQuadCurve(to: pt(3), control: pt(1)); i += 5
            case 4: path.addCurve(to: pt(5), control1: pt(1), control2: pt(3)); i += 7
            case 5: path.closeSubpath(); i += 1
            case 6: path = CGMutablePath(); i += 1
            case 7:
                touch(path.boundingBoxOfPath, 1)
                g.setFillColor(color(1)); g.addPath(path); g.fillPath(); i += 5
            case 8:
                touch(path.boundingBoxOfPath, CGFloat(p[i + 5]) + 1)
                g.setStrokeColor(color(1))
                g.setLineWidth(CGFloat(p[i + 5]))
                g.setLineCap(p[i + 6] == 1 ? .round : .butt)
                g.setLineJoin(p[i + 7] == 1 ? .round : .miter)
                g.addPath(path); g.strokePath(); i += 8
            case 9:
                if path.isEmpty { g.clip(to: .zero) } else { g.addPath(path); g.clip() }
                i += 1
            case 12, 13, 14:
                let s = Double(p[i + 1])
                var t = CatTarget(px: g.data!.assumingMemoryBound(to: UInt8.self), w: Int32(g.width), h: Int32(g.height), stride: g.bytesPerRow,
                                  scale: s * dpr, tx: (Double(p[i + 2]) - rect.minX) * dpr, ty: (Double(p[i + 3]) - rect.minY) * dpr, dirty: dirty)
                switch Int(p[i]) {
                case 12: cat_shadow_draw(&t)
                case 13: cat_body_draw(&t)
                default: // back to points: Core Graphics applies the pixel scale itself
                    t.scale = s; t.tx = Double(p[i + 2]); t.ty = Double(p[i + 3])
                    g.setFillColor(rim); cat_rim_draw(g, &t)
                }
                i += 4
            case 10: g.saveGState(); depth += 1; i += 1
            case 11: if depth > 0 { g.restoreGState(); depth -= 1 }; i += 1
            default: NSLog("CuteCursor: bad draw command"); i = end
            }
        }
        while depth >= 0 { g.restoreGState(); depth -= 1 }
    }
}
