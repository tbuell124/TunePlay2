import { useRef } from 'react';

interface NoteScrollProps {
  currentNote: { name: string; octave: number } | null;
  frequency: number;
  confidence: number;
}

export function NoteScroll({ currentNote, frequency, confidence }: NoteScrollProps) {
  return (
    <div 
      className="note-scroll-container mobile-optimized"
      data-testid="note-scroll"
    >
      {/* Prominent centered target note display */}
      <div className="flex items-center justify-center h-full">
        <div 
          className="text-center stage-text-container"
          style={{ 
            opacity: confidence > 0.3 ? 1 : 0.5
          }}
        >
          {currentNote ? (
            <>
              {/* Large prominent note name */}
              <div 
                className="font-bold text-primary transition-all duration-300"
                data-testid="target-note"
                style={{ 
                  fontSize: 'clamp(4rem, 12vw, 8rem)',
                  textShadow: '0 0 20px rgba(var(--tuning-color-rgb), 0.5)'
                }}
              >
                {currentNote.name}
              </div>
              
              {/* Octave label below note name */}
              <div 
                className="text-muted-foreground font-medium mt-2"
                data-testid="target-octave"
                style={{ 
                  fontSize: 'clamp(1.25rem, 4vw, 2rem)'
                }}
              >
                {currentNote.octave}
              </div>
            </>
          ) : (
            <div 
              className="text-muted-foreground font-medium"
              style={{ 
                fontSize: 'clamp(1.5rem, 5vw, 3rem)'
              }}
            >
              Listening...
            </div>
          )}
        </div>
      </div>
    </div>
  );
}