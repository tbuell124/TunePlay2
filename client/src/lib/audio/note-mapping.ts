export interface NoteData {
  name: string;
  octave: number;
  cents: number;
  frequency: number;
}

const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

/**
 * Convert frequency to musical note with cents deviation
 */
export function frequencyToNote(frequency: number, referenceA: number = 440): NoteData {
  // Calculate the number of semitones from A4
  const A4_INDEX = 9; // A is the 9th note in the chromatic scale (0-indexed)
  const A4_OCTAVE = 4;
  
  // Calculate semitones from A4
  const semitonesFromA4 = 12 * Math.log2(frequency / referenceA);
  const roundedSemitones = Math.round(semitonesFromA4);
  
  // Calculate cents deviation
  const cents = (semitonesFromA4 - roundedSemitones) * 100;
  
  // Calculate note index and octave
  const totalSemitones = A4_INDEX + A4_OCTAVE * 12 + roundedSemitones;
  const noteIndex = ((totalSemitones % 12) + 12) % 12;
  const octave = Math.floor(totalSemitones / 12);
  
  const noteName = NOTE_NAMES[noteIndex];
  
  // CRITICAL DEBUG: Log 110Hz note mapping calculation
  if (frequency >= 105 && frequency <= 115) {
    console.log(`🎵 [110Hz NOTE DEBUG] ${frequency.toFixed(2)}Hz mapping:
      - semitonesFromA4: ${semitonesFromA4.toFixed(3)}
      - roundedSemitones: ${roundedSemitones}
      - totalSemitones: ${totalSemitones}
      - noteIndex: ${noteIndex} (${NOTE_NAMES[noteIndex]})
      - octave: ${octave}
      - cents: ${cents.toFixed(1)}
      - RESULT: ${noteName}${octave} (Expected: A2)`);
  }
  
  return {
    name: noteName,
    octave,
    cents: Math.round(cents * 10) / 10, // Round to 1 decimal place
    frequency: Math.round(frequency * 100) / 100
  };
}

/**
 * Convert note name and octave to frequency
 */
export function noteToFrequency(noteName: string, octave: number, referenceA: number = 440): number {
  const noteIndex = NOTE_NAMES.indexOf(noteName);
  if (noteIndex === -1) {
    throw new Error(`Invalid note name: ${noteName}`);
  }
  
  const A4_INDEX = 9;
  const A4_OCTAVE = 4;
  
  const totalSemitones = noteIndex + octave * 12;
  const A4_TOTAL_SEMITONES = A4_INDEX + A4_OCTAVE * 12;
  
  const semitonesFromA4 = totalSemitones - A4_TOTAL_SEMITONES;
  
  return referenceA * Math.pow(2, semitonesFromA4 / 12);
}

/**
 * Get the closest note to a frequency
 */
export function getClosestNote(frequency: number, referenceA: number = 440): string {
  const noteData = frequencyToNote(frequency, referenceA);
  return `${noteData.name}${noteData.octave}`;
}

/**
 * Calculate the difference in cents between two frequencies
 */
export function getCentsDifference(freq1: number, freq2: number): number {
  return 1200 * Math.log2(freq1 / freq2);
}
