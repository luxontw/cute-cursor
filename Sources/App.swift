import AppKit
import JavaScriptCore
import ServiceManagement

final class App: NSObject, NSApplicationDelegate, NSMenuDelegate {
    private let engine: Engine
    private let sound = Sound()
    private let overlay = Overlay()
    private let cursor = CursorHider()
    private let grip = YarnGrip()
    private var volume: VolumeWatcher?
    private var space = Space()
    private var link: CADisplayLink?
    private var rate: Float = 0, movedAt = 0.0
    private var lastTime = 0.0, lastMouse = CGPoint(x: -1e6, y: -1e6), startTime = 0.0
    private var state = "idle", frames = 0
    private var gripDown = false
    private var status: NSStatusItem!
    private let menu = NSMenu()
    private let prefs = UserDefaults.standard
    private var active = true

    private let sizes: [(String, Double)] = [("小", 0.7), ("標準（原版）", 1), ("大", 1.4), ("特大", 2)]
    private let actions: [(String, String)] = [
        ("走路", "move"), ("奔跑", "run"), ("左手揮拍", "left"), ("右手揮拍", "right"), ("雙手揮拍", "both"),
        ("抓毛線球伸展", "drag"), ("載入中轉圈", "load"), ("翻滾", "scroll"), ("喵喵叫", "meow"),
        ("開心打呼", "gentle"), ("暈倒", "hard"), ("休息睡覺", "rest"),
    ]

    init(engine: Engine) {
        self.engine = engine
        prefs.register(defaults: ["sound": true, "hideCursor": true, "yarn": true, "size": 1.0, "bones": false])
        super.init()
    }

    private var now: Double { ProcessInfo.processInfo.systemUptime * 1000 }
    private var size: Double { prefs.double(forKey: "size") }
    private func list(_ r: CGRect) -> [Double] { [r.minX, r.minY, r.width, r.height] }
    private var home: CGRect { space.screens.first ?? CGRect(x: 0, y: 0, width: 1440, height: 900) }

    // MARK: Start

    func applicationDidFinishLaunching(_ n: Notification) {
        engine.dpr = space.dpr
        let notify: @convention(block) (String, String, String, Double) -> Void = { [weak self] kind, a, b, v in
            guard let self else { return }
            switch kind {
            case "state": self.state = a; self.sound.change(a, from: b)
            case "hit": self.sound.hit(a)
            default: self.sound.meow(v)
            }
        }
        sound.enabled = prefs.bool(forKey: "sound")
        engine.call("init", [
            "notify": JSValue(object: notify, in: engine.js) as Any, "size": size,
            "reduced": NSWorkspace.shared.accessibilityDisplayShouldReduceMotion,
            "home": list(home), "screens": space.screens.map(list), "width": space.size.width, "height": space.size.height,
            "dpr": space.dpr, "intro": true,
        ] as [String: Any])
        engine.call("setBones", prefs.bool(forKey: "bones"))
        engine.call("setYarn", prefs.bool(forKey: "yarn"))
        yarnBounds()
        overlay.rebuild(space, visible: true)
        grip.onDown = { [weak self] in
            guard let self else { return }
            self.gripDown = true
            let p = self.space.engine(NSEvent.mouseLocation)
            self.engine.call("yarnDown", p.x, p.y)
        }
        grip.onUp = { [weak self] in
            guard let self else { return }
            self.gripDown = false
            self.yarnBounds(at: NSEvent.mouseLocation)
            self.engine.call("yarnUp", self.now)
        }
        watchInput()
        volume = VolumeWatcher { [weak self] up in
            guard let self, self.active else { return }
            self.engine.call("meow", up ? 1 : 0)
        }
        buildMenu()
        let nc = NotificationCenter.default, ws = NSWorkspace.shared.notificationCenter
        nc.addObserver(self, selector: #selector(screensChanged), name: NSApplication.didChangeScreenParametersNotification, object: nil)
        ws.addObserver(self, selector: #selector(motionChanged), name: NSWorkspace.accessibilityDisplayOptionsDidChangeNotification, object: nil)
        startTime = now
        startLink()
    }

    func applicationWillTerminate(_ n: Notification) { cursor.update(hidden: false) }
    func applicationShouldHandleReopen(_ s: NSApplication, hasVisibleWindows: Bool) -> Bool { if !active { toggleActive() }; return false }

    // MARK: Input. Mouse events need no permission; the cat only reads position, buttons and scrolling.

    private func watchInput() {
        let mask: NSEvent.EventTypeMask = [.mouseMoved, .leftMouseDown, .rightMouseDown, .otherMouseDown, .leftMouseUp,
                                           .leftMouseDragged, .rightMouseDragged, .otherMouseDragged, .scrollWheel]
        NSEvent.addGlobalMonitorForEvents(matching: mask) { [weak self] e in self?.handle(e) }
        NSEvent.addLocalMonitorForEvents(matching: mask) { [weak self] e in self?.handle(e); return e }
    }

    private func handle(_ e: NSEvent) {
        guard active else { return }
        let screen = e.window.map { $0.convertPoint(toScreen: e.locationInWindow) } ?? e.locationInWindow
        let p = space.engine(screen), t = e.timestamp * 1000
        let onYarn = e.window === grip.window_ || gripDown
        switch e.type {
        case .scrollWheel:
            guard !e.modifierFlags.contains(.control) else { return }
            let k = e.hasPreciseScrollingDeltas ? 1.0 : 16.0
            engine.call("scroll", -e.scrollingDeltaX * k, -e.scrollingDeltaY * k, t)
        case .leftMouseDown:
            if !onYarn { engine.call("press", e.modifierFlags.contains(.control) ? "right" : "left", p.x, p.y, t) }
        case .rightMouseDown: engine.call("press", "right", p.x, p.y, t)
        case .otherMouseDown: if e.buttonNumber == 2 { engine.call("press", "both", p.x, p.y, t) }
        case .leftMouseUp: engine.call("release")
        default:
            lastMouse = screen
            movedAt = now
            engine.call("move", p.x, p.y, t)
        }
    }

    // MARK: Frames

    private func startLink() {
        link?.invalidate()
        guard active, let screen = NSScreen.screens.first else { return }
        let l = screen.displayLink(target: self, selector: #selector(tick(_:)))
        l.add(to: .main, forMode: .common)
        link = l
        rate = 0
        lastTime = 0
    }

    @objc private func tick(_ l: CADisplayLink) {
        let t = now, dt = lastTime == 0 ? 1.0 / 60 : min((t - lastTime) / 1000, 0.05)
        guard dt > 0 else { return }
        lastTime = t
        // Some apps swallow move events; the position itself is always available.
        let m = NSEvent.mouseLocation
        if hypot(m.x - lastMouse.x, m.y - lastMouse.y) > 0.5 {
            lastMouse = m
            movedAt = t
            let p = space.engine(m)
            engine.call("move", p.x, p.y, t)
        }
        let out = engine.frame(dt: dt, now: t)
        overlay.present(out.surfaces, dpr: space.dpr)
        sound.tick(state, dt: dt)
        // Full display rate while the pointer moves, 60 when it rests, 30 while the cat sleeps.
        let want: Float = t - movedAt < 700 ? 120 : out.calm ? 30 : 60
        if want != rate {
            rate = want
            l.preferredFrameRateRange = CAFrameRateRange(minimum: want / 2, maximum: want, preferred: want)
        }
        frames += 1
        if frames % 6 == 0 { cursor.update(hidden: prefs.bool(forKey: "hideCursor") && t - startTime > 1800) }
        placeGrip()
    }

    private func placeGrip() {
        guard prefs.bool(forKey: "yarn"), let b = engine.call("yarnBall")?.toArray() as? [Double], b.count == 3 else {
            if grip.window_.isVisible { grip.window_.orderOut(nil) }
            return
        }
        let r = b[2] + 10
        if !gripDown { grip.place(space.appKit(CGRect(x: b[0] - r, y: b[1] - r, width: r * 2, height: r * 2))) }
        if !grip.window_.isVisible { grip.window_.orderFrontRegardless() }
    }

    private func yarnBounds(at p: CGPoint? = nil) {
        guard let s = NSScreen.screens.first(where: { p != nil && NSMouseInRect(p!, $0.frame, false) }) ?? NSScreen.screens.first else { return }
        let r = space.engine(s.visibleFrame)
        engine.call("yarnBounds", r.minX, r.minY, r.width, r.height)
    }

    @objc private func screensChanged() {
        guard !NSScreen.screens.isEmpty else { return }
        space = Space()
        engine.dpr = space.dpr
        engine.call("setScreens", space.size.width, space.size.height, space.screens.map(list), list(home), space.dpr)
        yarnBounds()
        overlay.rebuild(space, visible: active)
        startLink()
    }
    @objc private func motionChanged() { engine.call("setReduced", NSWorkspace.shared.accessibilityDisplayShouldReduceMotion) }

    // MARK: Menu

    private func buildMenu() {
        status = NSStatusBar.system.statusItem(withLength: NSStatusItem.squareLength)
        let icon = Bundle.main.url(forResource: "menubar", withExtension: "svg").flatMap { NSImage(contentsOf: $0) }
        icon?.size = NSSize(width: 18, height: 18)
        icon?.isTemplate = true
        status.button?.image = icon
        status.button?.toolTip = "Cute Cursor"
        menu.delegate = self
        status.menu = menu
    }

    func menuNeedsUpdate(_ menu: NSMenu) {
        menu.removeAllItems()
        func add(_ title: String, _ action: Selector, to m: NSMenu? = nil, on: Bool? = nil, value: Any? = nil, key: String = "") {
            let i = NSMenuItem(title: title, action: action, keyEquivalent: key)
            i.target = self
            i.representedObject = value
            if let on { i.state = on ? .on : .off }
            (m ?? menu).addItem(i)
        }
        func sub(_ title: String) -> NSMenu {
            let i = NSMenuItem(title: title, action: nil, keyEquivalent: ""), m = NSMenu()
            i.submenu = m
            menu.addItem(i)
            return m
        }
        add(active ? "讓貓咪離開" : "叫貓咪回來", #selector(toggleActive))
        if active {
            let a = sub("動作")
            for (title, id) in actions { add(title, #selector(act(_:)), to: a, value: id) }
        }
        menu.addItem(.separator())
        let s = sub("大小")
        for (title, v) in sizes { add(title, #selector(setSize(_:)), to: s, on: abs(size - v) < 0.01, value: v) }
        add("聲音", #selector(toggle(_:)), on: prefs.bool(forKey: "sound"), value: "sound")
        add("毛線球", #selector(toggle(_:)), on: prefs.bool(forKey: "yarn"), value: "yarn")
        if cursor.available { add("以貓咪取代系統游標", #selector(toggle(_:)), on: prefs.bool(forKey: "hideCursor"), value: "hideCursor") }
        add("顯示骨架", #selector(toggle(_:)), on: prefs.bool(forKey: "bones"), value: "bones")
        menu.addItem(.separator())
        add("登入時自動開啟", #selector(toggleLogin), on: SMAppService.mainApp.status == .enabled)
        add("結束 Cute Cursor", #selector(quit), key: "q")
    }

    @objc private func act(_ i: NSMenuItem) { engine.call("trigger", i.representedObject as! String) }
    @objc private func setSize(_ i: NSMenuItem) {
        prefs.set(i.representedObject as! Double, forKey: "size")
        engine.call("setSize", size)
        yarnBounds()
    }
    @objc private func toggle(_ i: NSMenuItem) {
        let key = i.representedObject as! String, v = !prefs.bool(forKey: key)
        prefs.set(v, forKey: key)
        switch key {
        case "sound": sound.enabled = v
        case "yarn": engine.call("setYarn", v); placeGrip()
        case "bones": engine.call("setBones", v)
        default: cursor.update(hidden: v && active)
        }
    }
    @objc private func toggleActive() {
        active.toggle()
        if active { overlay.show(); startLink() } else {
            link?.invalidate(); link = nil
            overlay.hide(); grip.window_.orderOut(nil)
            sound.silence(); cursor.update(hidden: false)
            engine.call("release"); engine.call("leave")
        }
    }
    @objc private func toggleLogin() {
        do {
            if SMAppService.mainApp.status == .enabled { try SMAppService.mainApp.unregister() } else { try SMAppService.mainApp.register() }
        } catch { NSApp.activate(ignoringOtherApps: true); NSAlert(error: error).runModal() }
    }
    @objc private func quit() { NSApp.terminate(nil) }
}
