import { X } from "lucide-react";
import { TunerSettings } from "@/hooks/use-tuner-settings";
import { tuningPresets } from "@/lib/audio/tuning-presets";

interface SettingsModalProps {
  settings: TunerSettings;
  onUpdateSettings: (updates: Partial<TunerSettings>) => void;
  onClose: () => void;
}

export function SettingsModal({ settings, onUpdateSettings, onClose }: SettingsModalProps) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50" data-testid="settings-modal">
      <div className="bg-card rounded-2xl p-6 max-w-md w-full max-h-[80vh] overflow-y-auto space-y-6">
        
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">Settings</h2>
          <button
            data-testid="button-close-settings"
            className="p-2 hover:bg-muted rounded-lg transition-colors"
            onClick={onClose}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Reference A Calibration */}
        <div className="space-y-3">
          <label className="text-sm font-medium">Reference A Frequency</label>
          <div className="space-y-2">
            <input
              type="range"
              min="432"
              max="445"
              value={settings.referenceA}
              data-testid="slider-reference-a"
              className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer"
              onChange={(e) => onUpdateSettings({ referenceA: parseInt(e.target.value) })}
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>432 Hz</span>
              <span className="font-mono" data-testid="text-reference-a-display">
                {settings.referenceA} Hz
              </span>
              <span>445 Hz</span>
            </div>
          </div>
        </div>

        {/* Tuning Presets */}
        <div className="space-y-3">
          <label className="text-sm font-medium">Tuning Presets</label>
          <div className="grid grid-cols-2 gap-2">
            {tuningPresets.map((preset: any) => (
              <button
                key={preset.id}
                data-testid={`button-preset-${preset.id}`}
                className={`h-10 text-left px-3 rounded-lg text-sm transition-colors ${
                  settings.tuningPreset.id === preset.id
                    ? "bg-accent border-2 border-primary"
                    : "bg-muted hover:bg-accent"
                }`}
                onClick={() => onUpdateSettings({ tuningPreset: preset })}
              >
                {preset.name}
              </button>
            ))}
          </div>
        </div>

        {/* Noise Gate */}
        <div className="space-y-3">
          <label className="text-sm font-medium">Noise Gate Sensitivity</label>
          <div className="space-y-2">
            <input
              type="range"
              min="0"
              max="100"
              value={settings.noiseGate * 100}
              data-testid="slider-noise-gate"
              className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer"
              onChange={(e) => onUpdateSettings({ noiseGate: parseInt(e.target.value) / 100 })}
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Low</span>
              <span>Medium</span>
              <span>High</span>
            </div>
          </div>
        </div>

        {/* Haptic Feedback */}
        <div className="flex items-center justify-between">
          <label className="text-sm font-medium">Haptic Feedback</label>
          <button
            data-testid="button-toggle-haptics"
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
              settings.hapticFeedback ? "bg-primary" : "bg-muted"
            }`}
            onClick={() => onUpdateSettings({ hapticFeedback: !settings.hapticFeedback })}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                settings.hapticFeedback ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>

        {/* Instrument Type */}
        <div className="space-y-3">
          <label className="text-sm font-medium">Instrument</label>
          <div className="grid grid-cols-2 gap-2">
            <button
              data-testid="button-instrument-guitar"
              className={`h-10 rounded-lg text-sm font-medium transition-colors ${
                settings.instrument === "guitar"
                  ? "bg-accent border-2 border-primary"
                  : "bg-muted hover:bg-accent"
              }`}
              onClick={() => onUpdateSettings({ instrument: "guitar" })}
            >
              Guitar
            </button>
            <button
              data-testid="button-instrument-bass"
              className={`h-10 rounded-lg text-sm font-medium transition-colors ${
                settings.instrument === "bass"
                  ? "bg-accent border-2 border-primary"
                  : "bg-muted hover:bg-accent"
              }`}
              onClick={() => onUpdateSettings({ instrument: "bass" })}
            >
              Bass
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
