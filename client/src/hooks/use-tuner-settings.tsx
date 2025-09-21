import { useState, useEffect } from "react";
import { TuningPreset, tuningPresets } from "@/lib/audio/tuning-presets";
import { loadSettings, saveSettings } from "@/lib/storage";

export interface TunerSettings {
  referenceA: number;
  tuningPreset: TuningPreset;
  noiseGate: number;
  hapticFeedback: boolean;
  instrument: "guitar" | "bass";
  selectedString: number;
}

const defaultSettings: TunerSettings = {
  referenceA: 440,
  tuningPreset: tuningPresets[0], // Standard tuning
  noiseGate: 0.3,
  hapticFeedback: true,
  instrument: "guitar",
  selectedString: 0,
};

export function useTunerSettings() {
  const [settings, setSettings] = useState<TunerSettings>(defaultSettings);

  useEffect(() => {
    // Load settings from localStorage on mount
    const loadedSettings = loadSettings();
    if (loadedSettings) {
      setSettings({ ...defaultSettings, ...loadedSettings });
    }
  }, []);

  const updateSettings = (updates: Partial<TunerSettings>) => {
    const newSettings = { ...settings, ...updates };
    setSettings(newSettings);
    saveSettings(newSettings);
  };

  return {
    settings,
    updateSettings,
  };
}
