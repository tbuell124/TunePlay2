import { clamp } from '../theme';

const NOTE_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'] as const;

export type NoteName = `${(typeof NOTE_NAMES)[number]}${number}`;

export function midiToNoteName(midi: number): NoteName {
  const safe = clamp(Math.round(midi), 0, 127);
  const pitchClass = safe % 12;
  const octave = Math.floor(safe / 12) - 1;
  return `${NOTE_NAMES[pitchClass]}${octave}` as NoteName;
}

export function extractNoteParts(note: string) {
  const match = note.match(/^([A-G])([♯#♭b]?)(-?\d+)$/);
  if (!match) {
    return { letter: note, accidental: '', octave: '' };
  }
  return {
    letter: match[1],
    accidental: match[2] ?? '',
    octave: match[3] ?? ''
  };
}
