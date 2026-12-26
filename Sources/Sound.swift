import AVFoundation
import CoreAudio

/// Plays the sound effects, with their rates, gaps, loops and fades.
final class Sound {
    private final class Voice {
        let player = AVAudioPlayerNode()
        let speed = AVAudioUnitVarispeed()
        var gain: Float = 0, target: Float = 0, fade: Double = 0.1, stopping = false
        init(_ engine: AVAudioEngine, _ format: AVAudioFormat) {
            engine.attach(player); engine.attach(speed)
            engine.connect(player, to: speed, format: format)
            engine.connect(speed, to: engine.mainMixerNode, format: format)
        }
    }

    private let engine = AVAudioEngine()
    private var buffers: [String: AVAudioPCMBuffer] = [:]
    private var shots: [Voice] = [], next = 0
    private var loops: [String: Voice] = [:]
    private var playing: Set<String> = []
    private var lastPlayed: [String: Double] = [:]
    private var fallVoice: Voice?
    private var meowIndex = 0, sleepSince = -1e9, idle = 0.0
    private let rate = 1.06 // the black cat's voice

    var enabled = true { didSet { if !enabled { silence() } } }

    init() {
        for name in ["meow1", "meow2", "meow3", "meow4", "mew1", "mew2", "pat", "pats", "rub", "drop", "fall", "roll", "purr", "sleep"] {
            guard let url = Bundle.main.url(forResource: name, withExtension: "mp3", subdirectory: "sounds"),
                  let file = try? AVAudioFile(forReading: url),
                  let b = AVAudioPCMBuffer(pcmFormat: file.processingFormat, frameCapacity: AVAudioFrameCount(file.length)),
                  (try? file.read(into: b)) != nil else { NSLog("CuteCursor: missing sound %@", name); continue }
            buffers[name] = b
        }
        guard let format = buffers["pat"]?.format else { return }
        for (name, range) in ["roll": (0.1, 0.46), "purr": (0.1, 8.03263), "sleep": (0.1, 5.37363)] {
            buffers[name] = buffers[name].flatMap { cut($0, from: range.0, length: range.1) }
            loops[name] = Voice(engine, format)
        }
        shots = (0..<6).map { _ in Voice(engine, format) }
    }

    private func cut(_ b: AVAudioPCMBuffer, from: Double, length: Double) -> AVAudioPCMBuffer? {
        let sr = b.format.sampleRate, start = Int(from * sr)
        let count = min(Int(length * sr), Int(b.frameLength) - start)
        guard count > 0, let out = AVAudioPCMBuffer(pcmFormat: b.format, frameCapacity: AVAudioFrameCount(count)),
              let src = b.floatChannelData, let dst = out.floatChannelData else { return nil }
        out.frameLength = AVAudioFrameCount(count)
        for c in 0..<Int(b.format.channelCount) { dst[c].update(from: src[c] + start, count: count) }
        return out
    }

    private func running() -> Bool {
        idle = 0
        if !engine.isRunning { try? engine.start() }
        return engine.isRunning
    }

    @discardableResult
    private func shot(_ name: String, rate: Double = 1, vary: Double = 0.1, gap: Double = 0.04, group: String? = nil) -> Voice? {
        guard enabled, let b = buffers[name], !shots.isEmpty else { return nil }
        let now = ProcessInfo.processInfo.systemUptime, key = group ?? name
        if now - (lastPlayed[key] ?? -9) < gap { return nil }
        guard running() else { return nil }
        lastPlayed[key] = now
        let v = shots[next]
        next = (next + 1) % shots.count
        v.speed.rate = Float(rate * (1 + Double.random(in: -0.5...0.5) * vary))
        v.player.volume = 1
        v.player.stop()
        v.player.scheduleBuffer(b, at: nil)
        v.player.play()
        return v
    }

    private func loop(_ name: String, _ on: Bool, rate: Double = 1, fadeIn: Double, fadeOut: Double) {
        guard let v = loops[name], let b = buffers[name] else { return }
        if on, !playing.contains(name) {
            guard enabled, running() else { return }
            playing.insert(name)
            v.speed.rate = Float(rate)
            v.player.stop()
            v.gain = 0; v.target = 1; v.fade = fadeIn; v.stopping = false
            v.player.volume = 0
            v.player.scheduleBuffer(b, at: nil, options: .loops)
            v.player.play()
        } else if !on, playing.contains(name) {
            playing.remove(name)
            v.target = 0; v.fade = fadeOut; v.stopping = true
        }
    }

    func hit(_ side: String) { shot(side == "both" ? "pats" : "pat", vary: 0.16) }

    func meow(_ loud: Double) {
        if loud > 0.5 {
            meowIndex = (meowIndex + 1 + Int.random(in: 0...1)) % 4
            shot("meow\(meowIndex + 1)", rate: rate, gap: 0.7, group: "meow")
        } else {
            shot("mew\(Int.random(in: 1...2))", rate: rate, gap: 0.35, group: "meow")
        }
    }

    func change(_ state: String, from prev: String) {
        if state == "stretch" { shot("rub") } else if prev == "stretch", state != "spinFall" { shot("drop") }
        if state == "spinFall" { fallVoice = shot("fall", vary: 0) } else if prev == "spinFall" { fallVoice = nil }
        if state == "sleep" { sleepSince = ProcessInfo.processInfo.systemUptime }
    }

    var fading: Bool { loops.values.contains { $0.gain != $0.target } }

    func tick(_ state: String, dt: Double) {
        loop("purr", state == "purr360", rate: rate, fadeIn: 0.35, fadeOut: 0.6)
        loop("roll", state == "roll", fadeIn: 0.08, fadeOut: 0.12)
        loop("sleep", state == "sleep" && ProcessInfo.processInfo.systemUptime - sleepSince < 14, rate: rate, fadeIn: 1.2, fadeOut: 1.6)
        for v in loops.values where v.gain != v.target {
            if v.stopping {
                v.gain *= Float(exp(-dt / (v.fade / 3)))
                if v.gain < 0.003 { v.gain = 0; v.player.stop() }
            } else { v.gain = min(1, v.gain + Float(dt / v.fade)) }
            v.player.volume = v.gain
        }
        idle += dt
        if !playing.isEmpty { idle = 0 }
        if idle > 3, engine.isRunning { engine.pause() }
    }

    func silence() {
        fallVoice?.player.stop()
        fallVoice = nil
        for v in loops.values { v.player.stop(); v.gain = 0; v.target = 0 }
        playing.removeAll()
        engine.pause()
    }
}

/// Reports changes of the system volume. Needs no permission, unlike watching the volume keys.
final class VolumeWatcher {
    private var device = AudioObjectID(kAudioObjectUnknown)
    private var level: Float = -1
    private var muted = false
    private let onChange: (Bool) -> Void
    private lazy var valueBlock: AudioObjectPropertyListenerBlock = { [weak self] _, _ in self?.changed() }

    private static func address(_ s: AudioObjectPropertySelector, _ scope: AudioObjectPropertyScope) -> AudioObjectPropertyAddress {
        AudioObjectPropertyAddress(mSelector: s, mScope: scope, mElement: kAudioObjectPropertyElementMain)
    }
    private static let volume: AudioObjectPropertySelector = 0x766D_7663 // 'vmvc', virtual main volume

    init(_ onChange: @escaping (_ up: Bool) -> Void) {
        self.onChange = onChange
        var a = Self.address(kAudioHardwarePropertyDefaultOutputDevice, kAudioObjectPropertyScopeGlobal)
        AudioObjectAddPropertyListenerBlock(AudioObjectID(kAudioObjectSystemObject), &a, .main) { [weak self] _, _ in self?.attach() }
        attach()
    }

    private func attach() {
        var v = Self.address(Self.volume, kAudioDevicePropertyScopeOutput)
        var m = Self.address(kAudioDevicePropertyMute, kAudioDevicePropertyScopeOutput)
        if device != kAudioObjectUnknown {
            AudioObjectRemovePropertyListenerBlock(device, &v, .main, valueBlock)
            AudioObjectRemovePropertyListenerBlock(device, &m, .main, valueBlock)
        }
        var a = Self.address(kAudioHardwarePropertyDefaultOutputDevice, kAudioObjectPropertyScopeGlobal)
        var size = UInt32(MemoryLayout<AudioObjectID>.size)
        guard AudioObjectGetPropertyData(AudioObjectID(kAudioObjectSystemObject), &a, 0, nil, &size, &device) == noErr else { return }
        (level, muted) = read()
        AudioObjectAddPropertyListenerBlock(device, &v, .main, valueBlock)
        AudioObjectAddPropertyListenerBlock(device, &m, .main, valueBlock)
    }

    private func read() -> (Float, Bool) {
        var v = Self.address(Self.volume, kAudioDevicePropertyScopeOutput)
        var m = Self.address(kAudioDevicePropertyMute, kAudioDevicePropertyScopeOutput)
        var f: Float32 = 0, u: UInt32 = 0
        var fs = UInt32(4), us = UInt32(4)
        AudioObjectGetPropertyData(device, &v, 0, nil, &fs, &f)
        AudioObjectGetPropertyData(device, &m, 0, nil, &us, &u)
        return (f, u != 0)
    }

    private func changed() {
        let (l, m) = read()
        defer { level = l; muted = m }
        if m != muted { onChange(!m) } else if abs(l - level) > 0.001 { onChange(l > level) }
    }
}
