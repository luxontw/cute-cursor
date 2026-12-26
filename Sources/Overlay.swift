import AppKit
import IOSurface

/// Click-through transparent windows, one per display, that show the engine's surfaces.
final class Overlay {
    private final class Pane {
        let window: NSPanel
        let root = CALayer()
        let frame: CGRect // engine coordinates
        var layers: [Int: CALayer] = [:]

        init(screen: NSScreen, frame: CGRect) {
            self.frame = frame
            window = Overlay.panel(screen.frame)
            window.ignoresMouseEvents = true
            let view = NSView(frame: CGRect(origin: .zero, size: screen.frame.size))
            view.layer = root
            view.wantsLayer = true
            window.contentView = view
        }
    }

    private var panes: [Pane] = []
    private var pictures: [Int: IOSurface] = [:]

    static func panel(_ frame: CGRect) -> NSPanel {
        let w = NSPanel(contentRect: frame, styleMask: [.borderless, .nonactivatingPanel], backing: .buffered, defer: false)
        w.isOpaque = false
        w.backgroundColor = .clear
        w.hasShadow = false
        w.hidesOnDeactivate = false
        w.canHide = false
        w.isReleasedWhenClosed = false
        w.animationBehavior = .none
        w.level = NSWindow.Level(rawValue: Int(CGWindowLevelForKey(.cursorWindow)))
        w.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary, .stationary, .ignoresCycle]
        w.setFrame(frame, display: false)
        return w
    }

    func rebuild(_ space: Space, visible: Bool) {
        panes.forEach { $0.window.orderOut(nil) }
        panes = zip(NSScreen.screens, space.screens).map { Pane(screen: $0, frame: $1) }
        if visible { show() }
    }

    func show() { panes.forEach { $0.window.orderFrontRegardless() } }
    func hide() { panes.forEach { $0.window.orderOut(nil) } }

    // AppKit controls the root layer's orientation, so flip y here.
    private func place(_ r: CGRect, in pane: Pane) -> CGRect {
        CGRect(x: r.minX - pane.frame.minX, y: pane.frame.maxY - r.maxY, width: r.width, height: r.height)
    }

    /// Lets Core Animation play the cat, starting at the given frame. Rates below the loop's leave frames out.
    func play(_ loop: Loop, from start: Int, rate: Int) {
        let step = max(1, Int(Loop.rate) / rate), count = Loop.frames / step
        CATransaction.begin()
        CATransaction.setDisableActions(true)
        for pane in panes {
            guard let layer = pane.layers[3], loop.rect.intersects(pane.frame) else { continue }
            layer.contents = loop.surface
            layer.frame = place(loop.rect, in: pane)
            layer.contentsRect = loop.cells[start]
            let a = CAKeyframeAnimation(keyPath: "contentsRect")
            a.calculationMode = .discrete
            a.values = (0..<count).map { NSValue(rect: loop.cells[(start + $0 * step) % Loop.frames]) }
            a.keyTimes = (0...count).map { NSNumber(value: Double($0) / Double(count)) }
            a.duration = Loop.duration
            a.repeatCount = .infinity
            a.preferredFrameRateRange = CAFrameRateRange(minimum: Float(rate), maximum: Float(rate), preferred: Float(rate))
            layer.add(a, forKey: "loop")
        }
        CATransaction.commit()
    }

    func present(_ surfaces: [Surface], dpr: CGFloat) {
        CATransaction.begin()
        CATransaction.setDisableActions(true)
        for s in surfaces { if let i = s.content { pictures[s.id] = i } }
        for pane in panes {
            for (id, layer) in pane.layers where !surfaces.contains(where: { $0.id == id }) { layer.isHidden = true }
            for s in surfaces {
                let on = s.rect.intersects(pane.frame)
                guard on || pane.layers[s.id] != nil else { continue }
                let layer = pane.layers[s.id] ?? {
                    let l = CALayer()
                    pane.root.addSublayer(l)
                    pane.layers[s.id] = l
                    return l
                }()
                layer.isHidden = !on
                guard on else { continue }
                if layer.animation(forKey: "loop") != nil {
                    layer.removeAnimation(forKey: "loop")
                    layer.contentsRect = CGRect(x: 0, y: 0, width: 1, height: 1)
                }
                layer.contentsScale = dpr
                layer.contents = pictures[s.id]
                layer.zPosition = s.z
                layer.frame = place(s.rect, in: pane)
            }
        }
        CATransaction.commit()
    }
}

/// Maps between AppKit's global coordinates (y up) and the engine's (y down, origin at the top-left of all displays).
struct Space {
    let screens: [CGRect]
    let size: CGSize
    let dpr: CGFloat
    private let left: CGFloat, top: CGFloat

    init() {
        let all = NSScreen.screens
        let union = all.map(\.frame).reduce(CGRect.null) { $0.union($1) }
        let u = union.isNull ? CGRect(x: 0, y: 0, width: 1440, height: 900) : union
        left = u.minX
        top = u.maxY
        size = u.size
        dpr = all.map(\.backingScaleFactor).max() ?? 2
        let (l, t) = (left, top)
        screens = all.map { CGRect(x: $0.frame.minX - l, y: t - $0.frame.maxY, width: $0.frame.width, height: $0.frame.height) }
    }

    func engine(_ p: CGPoint) -> CGPoint { CGPoint(x: p.x - left, y: top - p.y) }
    func engine(_ r: CGRect) -> CGRect { CGRect(x: r.minX - left, y: top - r.maxY, width: r.width, height: r.height) }
    func appKit(_ r: CGRect) -> CGRect { CGRect(x: r.minX + left, y: top - r.maxY, width: r.width, height: r.height) }
}

/// Small invisible window over the yarn ball so that it can be picked up without clicking what lies below.
final class YarnGrip: NSView {
    let window_: NSPanel
    var onDown: (() -> Void)?
    var onUp: (() -> Void)?
    private var held = false

    init() {
        window_ = Overlay.panel(CGRect(x: 0, y: 0, width: 60, height: 60))
        window_.level = NSWindow.Level(rawValue: Int(CGWindowLevelForKey(.cursorWindow)) - 1)
        super.init(frame: CGRect(x: 0, y: 0, width: 60, height: 60))
        window_.contentView = self
    }
    required init?(coder: NSCoder) { fatalError() }

    func place(_ frame: CGRect) {
        let f = frame.integral
        if window_.frame != f { window_.setFrame(f, display: f.size != window_.frame.size) }
    }
    // Nearly transparent: fully clear pixels would let clicks fall through.
    override func draw(_ r: NSRect) {
        NSColor(white: 0, alpha: 0.012).setFill()
        NSBezierPath(ovalIn: bounds).fill()
    }
    override func acceptsFirstMouse(for event: NSEvent?) -> Bool { true }
    override func mouseDown(with event: NSEvent) { held = true; onDown?() }
    override func mouseUp(with event: NSEvent) { if held { held = false; onUp?() } }
}
