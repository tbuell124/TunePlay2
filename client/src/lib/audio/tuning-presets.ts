export interface TuningPreset {
  id: string;
  name: string;
  strings: string[];
  instrument: "guitar" | "bass";
}

export const tuningPresets: TuningPreset[] = [
  // Guitar tunings
  {
    id: "standard-guitar",
    name: "Standard",
    strings: ["E", "A", "D", "G", "B", "E"],
    instrument: "guitar"
  },
  {
    id: "drop-d",
    name: "Drop D",
    strings: ["D", "A", "D", "G", "B", "E"],
    instrument: "guitar"
  },
  {
    id: "dadgad",
    name: "DADGAD",
    strings: ["D", "A", "D", "G", "A", "D"],
    instrument: "guitar"
  },
  {
    id: "half-step-down",
    name: "Half Step Down",
    strings: ["D#", "G#", "C#", "F#", "A#", "D#"],
    instrument: "guitar"
  },
  {
    id: "open-g",
    name: "Open G",
    strings: ["D", "G", "D", "G", "B", "D"],
    instrument: "guitar"
  },
  {
    id: "open-d",
    name: "Open D",
    strings: ["D", "A", "D", "F#", "A", "D"],
    instrument: "guitar"
  },
  
  // Bass tunings
  {
    id: "standard-bass",
    name: "Standard",
    strings: ["E", "A", "D", "G"],
    instrument: "bass"
  },
  {
    id: "drop-d-bass",
    name: "Drop D",
    strings: ["D", "A", "D", "G"],
    instrument: "bass"
  },
  {
    id: "half-step-down-bass",
    name: "Half Step Down",
    strings: ["D#", "G#", "C#", "F#"],
    instrument: "bass"
  },
  {
    id: "whole-step-down-bass",
    name: "Whole Step Down",
    strings: ["D", "G", "C", "F"],
    instrument: "bass"
  }
];

/**
 * Get tuning presets for a specific instrument
 */
export function getTuningPresetsForInstrument(instrument: "guitar" | "bass"): TuningPreset[] {
  return tuningPresets.filter(preset => preset.instrument === instrument);
}

/**
 * Get standard tuning for an instrument
 */
export function getStandardTuning(instrument: "guitar" | "bass"): TuningPreset {
  const standardId = instrument === "guitar" ? "standard-guitar" : "standard-bass";
  const preset = tuningPresets.find(p => p.id === standardId);
  if (!preset) {
    throw new Error(`Standard tuning not found for ${instrument}`);
  }
  return preset;
}

/**
 * Get the expected frequency for a string in a tuning
 */
export function getStringFrequency(tuning: TuningPreset, stringIndex: number, referenceA: number = 440): number {
  const note = tuning.strings[stringIndex];
  if (!note) {
    throw new Error(`Invalid string index: ${stringIndex}`);
  }
  
  // Define standard octaves for each instrument
  const standardOctaves = {
    guitar: [2, 2, 3, 3, 3, 4], // Low E to High E
    bass: [1, 1, 2, 2] // Low E to High G
  };
  
  const octaves = standardOctaves[tuning.instrument];
  const octave = octaves[stringIndex];
  
  // Calculate frequency based on note and octave
  const noteIndex = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"].indexOf(note);
  const A4_INDEX = 9;
  const A4_OCTAVE = 4;
  
  const totalSemitones = noteIndex + octave * 12;
  const A4_TOTAL_SEMITONES = A4_INDEX + A4_OCTAVE * 12;
  const semitonesFromA4 = totalSemitones - A4_TOTAL_SEMITONES;
  
  return referenceA * Math.pow(2, semitonesFromA4 / 12);
}
