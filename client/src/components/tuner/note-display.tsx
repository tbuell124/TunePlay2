interface NoteDisplayProps {
  noteName: string;
  octave: number;
  frequency: number;
}

export function NoteDisplay({ noteName, octave, frequency }: NoteDisplayProps) {
  return (
    <div className="text-center space-y-2">
      <div className="text-5xl font-bold tracking-normal" data-testid="text-note-name" style={{fontSize: 'clamp(2.5rem, 8vw, 3rem)'}}>
        {noteName}
      </div>
      <div className="text-base text-muted-foreground font-mono" data-testid="text-octave" style={{fontSize: 'clamp(0.875rem, 3vw, 1rem)'}}>
        {octave ? `${octave}${getOrdinal(octave)} Octave` : ""}
      </div>
    </div>
  );
}

function getOrdinal(n: number): string {
  const suffixes = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return suffixes[(v - 20) % 10] || suffixes[v] || suffixes[0];
}
