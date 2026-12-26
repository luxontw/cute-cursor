import AppKit

/// Hides the system pointer even while other apps are in front.
/// macOS has no public call for that, so the window server's own property is looked up at run time;
/// if it ever disappears, the normal pointer simply stays visible. The pointer always returns when the app quits.
final class CursorHider {
    private typealias MainConnection = @convention(c) () -> Int32
    private typealias SetProperty = @convention(c) (Int32, Int32, CFString, CFTypeRef) -> Int32
    private typealias IsVisible = @convention(c) () -> Int32
    private let isVisible: IsVisible?
    private var count = 0
    let available: Bool

    init() {
        func find<T>(_ name: String, _ type: T.Type) -> T? {
            dlsym(UnsafeMutableRawPointer(bitPattern: -2), name).map { unsafeBitCast($0, to: type) }
        }
        isVisible = find("CGCursorIsVisible", IsVisible.self)
        if let main = find("CGSMainConnectionID", MainConnection.self), let set = find("CGSSetConnectionProperty", SetProperty.self) {
            let c = main()
            available = set(c, c, "SetsCursorInBackground" as CFString, kCFBooleanTrue) == 0
        } else { available = false }
    }

    var visible: Bool { isVisible.map { $0() != 0 } ?? (count == 0) }

    /// Call regularly: some apps bring the pointer back.
    func update(hidden: Bool) {
        if hidden, available {
            if count == 0 || (visible && count < 200) { if CGDisplayHideCursor(CGMainDisplayID()) == .success { count += 1 } }
        } else {
            while count > 0 { CGDisplayShowCursor(CGMainDisplayID()); count -= 1 }
        }
    }
}
