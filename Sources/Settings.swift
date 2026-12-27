import AppKit
import ServiceManagement
import SwiftUI

/// What the user can choose. Menu and window only write these; App watches them and applies each change.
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

private struct SettingsView: View {
    let canHideCursor: Bool
    @AppStorage(Setting.sound.rawValue) private var sound = true
    @AppStorage(Setting.yarn.rawValue) private var yarn = true
    @AppStorage(Setting.hideCursor.rawValue) private var hideCursor = true
    @AppStorage(Setting.bones.rawValue) private var bones = false
    @AppStorage(Setting.size.rawValue) private var size = 1.0
    @AppStorage(Setting.frameRate.rawValue) private var frameRate = 120
    @State private var login = LoginItem.enabled

    var body: some View {
        Form {
            Section(localized("settings.general")) {
                Toggle(localized("settings.openAtLogin"), isOn: Binding(get: { login }, set: { LoginItem.set($0); login = LoginItem.enabled }))
                Toggle(localized("settings.sound"), isOn: $sound)
            }
            Section(localized("settings.cat")) {
                Picker(localized("settings.size"), selection: $size) {
                    ForEach(Setting.sizes, id: \.value) { Text($0.name).tag($0.value) }
                }
                Toggle(localized("settings.yarn"), isOn: $yarn)
                if canHideCursor { Toggle(localized("settings.hideCursor"), isOn: $hideCursor) }
                Toggle(localized("settings.bones"), isOn: $bones)
            }
            Section(localized("settings.performance")) {
                Picker(localized("settings.frameRate"), selection: $frameRate) {
                    ForEach(Setting.frameRates, id: \.self) { Text(localized("settings.fps", $0)).tag($0) }
                }
            }
            // In a footer, so the button has no box behind it.
            Section {} footer: {
                Button(localized("menu.quit")) { NSApp.terminate(nil) }.frame(maxWidth: .infinity, alignment: .trailing).padding(.top, 20)
            }
        }
        .formStyle(.grouped)
        .frame(width: 460)
        .fixedSize()
        // The login item can also be changed in System Settings.
        .onReceive(NotificationCenter.default.publisher(for: NSWindow.didBecomeKeyNotification)) { _ in login = LoginItem.enabled }
    }
}

final class SettingsWindow {
    private var window: NSWindow?

    func show(canHideCursor: Bool) {
        if window == nil {
            let w = NSWindow(contentViewController: NSHostingController(rootView: SettingsView(canHideCursor: canHideCursor)))
            w.styleMask = [.titled, .closable]
            w.title = localized("settings.title")
            w.isReleasedWhenClosed = false
            w.collectionBehavior = .moveToActiveSpace
            w.center()
            window = w
        }
        NSApp.activate(ignoringOtherApps: true)
        window?.makeKeyAndOrderFront(nil)
    }
}
