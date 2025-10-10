import AVFoundation

@objc public final class TunePlayAudioSession: NSObject {
  @objc public static let shared = TunePlayAudioSession()

  private override init() {
    super.init()
  }

  @objc public func configure(sampleRate: Double, hopSize: UInt32) throws {
    let session = AVAudioSession.sharedInstance()

    let bufferDuration = Double(hopSize) / max(sampleRate, 1.0)

    try session.setCategory(.playAndRecord, options: [
      .mixWithOthers,
      .defaultToSpeaker,
      .allowBluetooth,
      .allowBluetoothA2DP,
      .allowAirPlay
    ])

    try session.setMode(.measurement)
    try session.setPreferredSampleRate(sampleRate)
    try session.setPreferredIOBufferDuration(bufferDuration)
    try session.setActive(true, options: [])
  }

  @objc public func deactivate() {
    let session = AVAudioSession.sharedInstance()
    try? session.setActive(false, options: [.notifyOthersOnDeactivation])
  }
}
