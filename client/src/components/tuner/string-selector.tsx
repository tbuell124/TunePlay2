import { TuningPreset } from "@/lib/audio/tuning-presets";

interface StringSelectorProps {
  tuningPreset: TuningPreset;
  selectedString: number;
  onStringSelect: (string: number) => void;
  isAutoMode: boolean;
}

export function StringSelector({ tuningPreset, selectedString, onStringSelect, isAutoMode }: StringSelectorProps) {
  const getStringOrdinal = (index: number) => {
    const ordinals = ["1st", "2nd", "3rd", "4th", "5th", "6th"];
    return ordinals[tuningPreset.strings.length - 1 - index] || `${index + 1}th`;
  };

  return (
    <div className="space-y-2" data-testid="string-selector">
      <div className="text-sm text-muted-foreground text-center">
        {tuningPreset.instrument === "guitar" ? "Guitar Strings" : "Bass Strings"}
      </div>
      <div className={`grid gap-2 ${tuningPreset.strings.length === 6 ? "grid-cols-6" : "grid-cols-4"}`}>
        {tuningPreset.strings.map((note: string, index: number) => (
          <button
            key={index}
            data-testid={`button-string-${index}`}
            className={`h-12 rounded-lg flex flex-col items-center justify-center transition-colors text-sm font-medium ${
              !isAutoMode && selectedString === index
                ? "bg-accent border-2 border-primary"
                : "bg-muted hover:bg-accent"
            }`}
            onClick={() => onStringSelect(index)}
            disabled={isAutoMode}
          >
            <span className="font-mono">{note}</span>
            <span className="text-xs text-muted-foreground">
              {getStringOrdinal(index)}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
