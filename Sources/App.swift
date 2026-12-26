import AppKit
import JavaScriptCore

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
    private var gripDown = false, pressed = false
    private var status: NSStatusItem!
    private let menu = NSMenu(), settings = SettingsWindow()
    private let prefs = UserDefaults.standard
    private var active = true
    private var recorder: Recorder?, loop: Loop?, firstFrame = 0.0, parkedFrom = 0, parkedAt = 0.0, restTimer: Timer?

    private let actions: [(String, String)] = [
        (localized("action.walk"), "move"), (localized("action.run"), "run"), (localized("action.left"), "left"),
        (localized("action.right"), "right"), (localized("action.both"), "both"), (localized("action.drag"), "drag"),
        (localized("action.load"), "load"), (localized("action.roll"), "scroll"), (localized("action.meow"), "meow"),
        (localized("action.purr"), "gentle"), (localized("action.dizzy"), "hard"), (localized("action.sleep"), "rest"),
    ]

    init(engine: Engine) {
        self.engine = engine
        prefs.register(defaults: Setting.defaults)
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
            self.send("yarnDown", p.x, p.y)
        }
        grip.onUp = { [weak self] in
            guard let self else { return }
            self.gripDown = false
            self.yarnBounds(at: NSEvent.mouseLocation)
            self.send("yarnUp", self.now)
        }
        watchInput()
        volume = VolumeWatcher { [weak self] up in
            guard let self, self.active else { return }
            self.send("meow", up ? 1 : 0)
        }
        buildMenu()
        let nc = NotificationCenter.default, ws = NSWorkspace.shared.notificationCenter
        nc.addObserver(self, selector: #selector(screensChanged), name: NSApplication.didChangeScreenParametersNotification, object: nil)
        ws.addObserver(self, selector: #selector(motionChanged), name: NSWorkspace.accessibilityDisplayOptionsDidChangeNotification, object: nil)
        for s in Setting.allCases { prefs.addObserver(self, forKeyPath: s.rawValue, context: nil) }
        startTime = now
        startLink()
        if !openedAtLogin { showSettings() }
    }

    /// Whether macOS started the app as a login item, rather than the user by opening it.
    private var openedAtLogin: Bool {
        let e = NSAppleEventManager.shared().currentAppleEvent
        return e?.eventID == kAEOpenApplication && e?.paramDescriptor(forKeyword: keyAEPropData)?.enumCodeValue == keyAELaunchedAsLogInItem
    }

    func applicationWillTerminate(_ n: Notification) { cursor.update(hidden: false) }
    func applicationShouldHandleReopen(_ s: NSApplication, hasVisibleWindows: Bool) -> Bool { 
        if !active { toggleActive() }
        showSettings()
        return false
    }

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
            send("scroll", -e.scrollingDeltaX * k, -e.scrollingDeltaY * k, t)
        case .leftMouseDown:
            pressed = true
            if !onYarn { send("press", e.modifierFlags.contains(.control) ? "right" : "left", p.x, p.y, t) }
        case .rightMouseDown: send("press", "right", p.x, p.y, t)
        case .otherMouseDown: if e.buttonNumber == 2 { send("press", "both", p.x, p.y, t) }
        case .leftMouseUp: letGo()
        default:
            lastMouse = screen
            movedAt = now
            send("move", p.x, p.y, t)
        }
    }

    private func letGo() {
        pressed = false
        send("release")
    }

    // MARK: Rest

    @discardableResult
    private func send(_ name: String, _ args: Any...) -> JSValue? {
        unpark()
        return engine.host.invokeMethod(name, withArguments: args)
    }

    /// Records the sleeping cat, then hands the loop to Core Animation.
    private func rest(_ out: [Surface], _ t: Double) {
        guard let key = engine.call("restKey")?.toString(), let cat = out.first(where: { $0.id == 3 }) else { return }
        if loop?.key != key {
            if recorder?.key != key { recorder = Recorder(key: key); firstFrame = engine.call("restFrame")!.toDouble() }
            guard let r = recorder, let s = cat.content else { return }
            r.add(s, dirty: engine.painted(3), rect: cat.rect)
            guard r.full else { return }
            loop = r.finish(dpr: space.dpr, colors: engine.space)
            recorder = nil
        }
        guard let loop else { return }
        let next = engine.call("restFrame")!.toDouble() + 1 - firstFrame
        parkedFrom = (Int(next.rounded()) % Loop.frames + Loop.frames) % Loop.frames
        parkedAt = t
        overlay.play(loop, from: parkedFrom, rate: min(prefs.integer(forKey: Setting.frameRate.rawValue), 60))
        link?.isPaused = true
        watch(fast: true)
    }

    private func unpark() {
        guard parkedAt > 0 else { return }
        let t = now, missed = Int((t - parkedAt) / 1000 * Loop.rate) % Loop.frames
        parkedAt = 0
        restTimer?.invalidate()
        restTimer = nil
        engine.call("skip", missed, t)
        lastTime = t
        movedAt = t
        link?.isPaused = false
    }

    /// What little remains to be done while the cat plays by itself.
    private func watch(fast: Bool) {
        restTimer?.invalidate()
        let step = fast ? 1.0 / 60 : 0.1
        let timer = Timer(timeInterval: step, repeats: true) { [weak self] _ in
            guard let self else { return }
            self.sound.tick(self.state, dt: step)
            self.cursor.update(hidden: self.prefs.bool(forKey: "hideCursor"))
            let m = NSEvent.mouseLocation
            if hypot(m.x - self.lastMouse.x, m.y - self.lastMouse.y) > 0.5 { self.unpark(); return }
            if self.sound.fading != fast { self.watch(fast: !fast) }
        }
        timer.tolerance = fast ? 0 : 0.03
        RunLoop.main.add(timer, forMode: .common)
        restTimer = timer
    }

    // MARK: Frames

    private func startLink() {
        link?.invalidate()
        unpark()
        recorder = nil
        loop = nil
        guard active, let screen = NSScreen.screens.first else { return }
        let l = screen.displayLink(target: self, selector: #selector(tick(_:)))
        l.add(to: .main, forMode: .common)
        link = l
        rate = 0
        lastTime = 0
    }

    @objc private func tick(_ l: CADisplayLink) {
        let t = now, dt = recorder != nil ? 1 / Loop.rate : lastTime == 0 ? 1.0 / 60 : min((t - lastTime) / 1000, 0.05)
        guard dt > 0 else { return }
        lastTime = t
        // Some apps swallow move events; the position itself is always available.
        let m = NSEvent.mouseLocation
        if hypot(m.x - lastMouse.x, m.y - lastMouse.y) > 0.5 {
            lastMouse = m
            movedAt = t
            let p = space.engine(m)
            send("move", p.x, p.y, t)
        }
        // Menus, controls and window dragging keep the mouse-up event to themselves, and the cat would hold on forever.
        if pressed, NSEvent.pressedMouseButtons & 1 == 0 { letGo() }
        let out = engine.frame(dt: dt, now: t)
        overlay.present(out.surfaces, dpr: space.dpr)
        sound.tick(state, dt: dt)
        // The chosen rate while the pointer moves, at most 60 when it rests, nothing at all once the cat's sleep is recorded.
        // The recording itself always takes 60.
        let most = Float(prefs.integer(forKey: Setting.frameRate.rawValue))
        let want = out.calm ? 60 : t - movedAt < 700 ? most : min(most, 60)
        if want != rate {
            rate = want
            l.preferredFrameRateRange = CAFrameRateRange(minimum: want / 2, maximum: want, preferred: want)
        }
        frames += 1
        if frames % 6 == 0 { cursor.update(hidden: prefs.bool(forKey: "hideCursor") && t - startTime > 1800) }
        if out.surfaces.contains(where: { $0.id == 2 && $0.content != nil }) { placeGrip() }
        if out.calm, rate == 60, t - startTime > 4000 { rest(out.surfaces, t) } else if !out.calm { recorder = nil; loop = nil }
    }

    private func placeGrip() {
        guard active, prefs.bool(forKey: "yarn"), let b = engine.call("yarnBall")?.toArray() as? [Double], b.count == 3 else {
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
        send("yarnBounds", r.minX, r.minY, r.width, r.height)
    }

    @objc private func screensChanged() {
        guard !NSScreen.screens.isEmpty else { return }
        space = Space()
        engine.dpr = space.dpr
        send("setScreens", space.size.width, space.size.height, space.screens.map(list), list(home), space.dpr)
        yarnBounds()
        overlay.rebuild(space, visible: active)
        startLink()
    }
    @objc private func motionChanged() { send("setReduced", NSWorkspace.shared.accessibilityDisplayShouldReduceMotion) }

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
        // Never visible, but gives the settings window its shortcuts.
        let main = NSMenu(), top = NSMenuItem(), keys = NSMenu()
        keys.addItem(withTitle: localized("menu.settings"), action: #selector(showSettings), keyEquivalent: ",").target = self
        keys.addItem(withTitle: localized("menu.closeWindow"), action: #selector(NSWindow.performClose(_:)), keyEquivalent: "w")
        keys.addItem(withTitle: localized("menu.quit"), action: #selector(quit), keyEquivalent: "q").target = self
        top.submenu = keys
        main.addItem(top)
        NSApp.mainMenu = main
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
        func toggle(_ title: String, _ s: Setting) { add(title, #selector(toggle(_:)), on: prefs.bool(forKey: s.rawValue), value: s.rawValue) }
        add(active ? localized("menu.hideCat") : localized("menu.showCat"), #selector(toggleActive))
        if active {
            let a = sub(localized("menu.actions"))
            for (title, id) in actions { add(title, #selector(act(_:)), to: a, value: id) }
        }
        menu.addItem(.separator())
        let s = sub(localized("settings.size"))
        for (title, v) in Setting.sizes { add(title, #selector(setSize(_:)), to: s, on: abs(size - v) < 0.01, value: v) }
        toggle(localized("settings.sound"), .sound)
        toggle(localized("settings.yarn"), .yarn)
        if cursor.available { toggle(localized("settings.hideCursor"), .hideCursor) }
        menu.addItem(.separator())
        add(localized("settings.openAtLogin"), #selector(toggleLogin), on: LoginItem.enabled)
        add(localized("menu.settings"), #selector(showSettings), key: ",")
        add(localized("menu.quit"), #selector(quit), key: "q")
    }

    @objc private func act(_ i: NSMenuItem) { send("trigger", i.representedObject as! String) }
    @objc private func setSize(_ i: NSMenuItem) { prefs.set(i.representedObject as! Double, forKey: Setting.size.rawValue) }
    @objc private func toggle(_ i: NSMenuItem) {
        let key = i.representedObject as! String
        prefs.set(!prefs.bool(forKey: key), forKey: key)
    }
    @objc private func toggleLogin() { LoginItem.set(!LoginItem.enabled) }
    @objc private func showSettings() { settings.show(canHideCursor: cursor.available) }

    /// A setting changed, in the menu or in the window.
    override func observeValue(forKeyPath key: String?, of object: Any?, change: [NSKeyValueChangeKey: Any]?, context: UnsafeMutableRawPointer?) {
        guard let key, let setting = Setting(rawValue: key) else { return }
        switch setting {
        case .sound: sound.enabled = prefs.bool(forKey: key)
        case .yarn: send("setYarn", prefs.bool(forKey: key)); placeGrip()
        case .bones: send("setBones", prefs.bool(forKey: key))
        case .hideCursor: cursor.update(hidden: prefs.bool(forKey: key) && active)
        case .size: send("setSize", size); yarnBounds()
        case .frameRate: unpark() // the next frame picks it up
        }
    }

    @objc private func toggleActive() {
        unpark()
        active.toggle()
        if active { overlay.show(); placeGrip(); startLink() } else {
            link?.invalidate(); link = nil
            overlay.hide(); grip.window_.orderOut(nil)
            sound.silence(); cursor.update(hidden: false)
            letGo(); send("leave")
        }
    }
    @objc private func quit() { NSApp.terminate(nil) }
}
