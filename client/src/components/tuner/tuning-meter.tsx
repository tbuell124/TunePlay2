interface TuningMeterProps {
  needleRotation: number;
  isInTune: boolean;
}

export function TuningMeter({ needleRotation, isInTune }: TuningMeterProps) {
  return (
    <div className="relative w-80 h-40 overflow-hidden" data-testid="tuning-meter">
      {/* Background arc */}
      <div className="absolute inset-0 rounded-t-full border-8 border-muted"></div>
      
      {/* Colored pitch indicator */}
      <div className="absolute inset-2 rounded-t-full h-36 pitch-indicator"></div>
      
      {/* Center marker */}
      <div className="absolute top-2 left-1/2 transform -translate-x-1/2 w-1 h-8 bg-foreground"></div>
      
      {/* Needle */}
      <div
        className={`absolute bottom-0 left-1/2 transform -translate-x-1/2 origin-bottom tuning-needle ${
          isInTune ? "pulse-animation" : ""
        }`}
        style={{ transform: `translateX(-50%) rotate(${needleRotation}deg)` }}
        data-testid="tuning-needle"
      >
        <div className="w-1 h-32 bg-foreground rounded-full shadow-lg"></div>
        <div className="absolute -bottom-2 left-1/2 transform -translate-x-1/2 w-4 h-4 bg-foreground rounded-full"></div>
      </div>
      
      {/* Scale markers */}
      <div className="absolute bottom-0 left-1/4 w-0.5 h-4 bg-muted-foreground"></div>
      <div className="absolute bottom-0 right-1/4 w-0.5 h-4 bg-muted-foreground"></div>
    </div>
  );
}
