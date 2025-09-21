interface NoteScrollProps {
  currentNote: { name: string; octave: number } | null;
  frequency: number;
  confidence: number;
}

export function NoteScroll({ currentNote, frequency, confidence }: NoteScrollProps) {
  // Notes in chromatic order
  const notes = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  
  // Calculate continuous MIDI-based scroll position
  const getMidiBasedScrollPosition = () => {
    if (frequency <= 0 || confidence < 0.3) return 0;
    
    // Convert frequency to MIDI note number (A4 = 440 Hz = MIDI 69)
    const midiNote = 69 + 12 * Math.log2(frequency / 440);
    
    // Map MIDI note to scroll position - continuous positioning
    // Show range from MIDI 20 (bass low notes) to MIDI 90 (high guitar notes)
    const minMidi = 20; // ~20 Hz
    const maxMidi = 90; // ~1400 Hz
    
    // Clamp and normalize MIDI note to scroll percentage
    const clampedMidi = Math.max(minMidi, Math.min(maxMidi, midiNote));
    const normalizedPosition = (clampedMidi - minMidi) / (maxMidi - minMidi);
    
    // Return scroll percentage (inverted to scroll right for higher pitches)
    return normalizedPosition * 100;
  };

  const scrollPosition = getMidiBasedScrollPosition();

  // Generate note positions for the scroll
  const notePositions: Array<{
    note: string;
    octave: number;
    position: number;
    isActive: boolean;
  }> = [];
  for (let octave = 1; octave <= 8; octave++) {
    notes.forEach((note, index) => {
      notePositions.push({
        note,
        octave,
        position: ((octave - 1) * 12 + index) * 8.33, // Spread out the notes
        isActive: currentNote?.name === note && currentNote?.octave === octave
      });
    });
  }

  return (
    <div className="note-scroll-container mobile-scroll-container mobile-optimized" data-testid="note-scroll">
      {/* Background track */}
      <div className="note-track mobile-optimized">
        {/* Note content */}
        <div 
          className="note-content mobile-optimized"
          style={{ 
            opacity: confidence > 0.3 ? 1 : 0.5
          }}
        >
          {/* Note indicators - continuous MIDI-based positioning */}
          <div 
            className="note-indicators"
            style={{
              transform: `translateX(${-scrollPosition}%)`,
              transition: 'transform 600ms cubic-bezier(0.25, 0.46, 0.45, 0.94)', // Smooth slow movement
              willChange: 'transform'
            }}
          >
            {notePositions.map((noteData, index) => (
              <div
                key={`${noteData.note}-${noteData.octave}`}
                className={`note-indicator ${noteData.isActive ? 'active-note' : ''}`}
                style={{ left: `${noteData.position}%` }}
              >
                <div className="note-name">{noteData.note}</div>
                {noteData.note === 'C' && (
                  <div className="octave-label">{noteData.octave}</div>
                )}
              </div>
            ))}
          </div>
          
          {/* Frequency display */}
          {currentNote && confidence > 0.5 && (
            <div className="frequency-display">
              <span className="frequency-value">{frequency.toFixed(1)} Hz</span>
            </div>
          )}
        </div>
      </div>
      
      {/* Central pin removed - will be handled by main tuner page */}
    </div>
  );
}