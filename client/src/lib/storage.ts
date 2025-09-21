import { TunerSettings } from "@/hooks/use-tuner-settings";

const STORAGE_KEY = "tuneplay-settings";

/**
 * Save tuner settings to localStorage
 */
export function saveSettings(settings: Partial<TunerSettings>): void {
  try {
    const settingsToSave = {
      ...settings,
      // Don't save the full tuning preset object, just the ID
      tuningPreset: settings.tuningPreset ? {
        id: settings.tuningPreset.id,
        name: settings.tuningPreset.name,
        strings: settings.tuningPreset.strings,
        instrument: settings.tuningPreset.instrument
      } : undefined
    };
    
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settingsToSave));
  } catch (error) {
    console.error("Failed to save settings:", error);
  }
}

/**
 * Load tuner settings from localStorage
 */
export function loadSettings(): Partial<TunerSettings> | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return null;
    
    return JSON.parse(stored);
  } catch (error) {
    console.error("Failed to load settings:", error);
    return null;
  }
}

/**
 * Clear all stored settings
 */
export function clearSettings(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.error("Failed to clear settings:", error);
  }
}
