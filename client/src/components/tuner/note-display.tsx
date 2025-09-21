interface NoteDisplayProps {
  noteName: string;
  octave: number;
  frequency: number;
}

export function NoteDisplay({ noteName, octave, frequency }: NoteDisplayProps) {
  return (
    <div className="text-center space-y-2">
      <div className="text-8xl font-bold tracking-tight" data-testid="text-note-name">
        {noteName}
      </div>
      <div className="text-2xl text-muted-foreground font-mono" data-testid="text-octave">
        {octave ? `${octave}${getOrdinal(octave)} Octave` : ""}
      </div>
      <div className="text-lg text-muted-foreground" data-testid="text-frequency">
        {frequency.toFixed(2)} Hz
      </div>
    </div>
  );
}

function getOrdinal(n: number): string {
  const suffixes = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return suffixes[(v - 20) % 10] || suffixes[v] || suffixes[0];
}
