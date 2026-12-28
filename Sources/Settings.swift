import AppKit
import ServiceManagement

/// What the user can choose. The menu only writes these; App watches them and applies each change.
enum Setting: String, CaseIterable {
    case sound, yarn, hideCursor, size, bones, frameRate

    static let defaults: [String: Any] = ["sound": true, "yarn": true, "hideCursor": true, "size": 1.0, "bones": false, "frameRate": 120]
    static let frameRates = [120, 60, 30]
    static var sizes: [(name: String, value: Double)] {
        [(localized("size.small"), 0.7), (localized("size.standard"), 1), (localized("size.large"), 1.4), (localized("size.extraLarge"), 2)]
    }
}

enum LoginItem {
    static var enabled: Bool { SMAppService.mainApp.status == .enabled }

    static func set(_ on: Bool) {
        do {
            if on { try SMAppService.mainApp.register() } else { try SMAppService.mainApp.unregister() }
        } catch {
            // Turned off earlier in System Settings: only the user can allow it again, there.
            if SMAppService.mainApp.status != .requiresApproval { NSApp.activate(ignoringOtherApps: true); NSAlert(error: error).runModal() }
        }
        if on, SMAppService.mainApp.status == .requiresApproval { SMAppService.openSystemSettingsLoginItems() }
    }
}
