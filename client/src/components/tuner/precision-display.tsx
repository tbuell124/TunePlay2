interface PrecisionDisplayProps {
  centsOffset: number;
  precisionPosition: number;
  isInTune: boolean;
}

export function PrecisionDisplay({ centsOffset, precisionPosition, isInTune }: PrecisionDisplayProps) {
  return (
    <div className="w-full max-w-sm space-y-4" data-testid="precision-display">
      {/* Cents display */}
      <div className="text-center">
        <div className="text-xl font-bold font-mono" data-testid="text-cents-offset" style={{fontSize: 'clamp(1rem, 4vw, 1.5rem)'}}>
          {centsOffset > 0 ? "+" : ""}{Math.round(centsOffset)}¢
        </div>
        <div className="text-sm text-muted-foreground">cents from target</div>
      </div>
      
      {/* Precision bar */}
      <div className="relative">
        <div className="h-8 bg-muted rounded-lg overflow-hidden">
          <div className="h-full pitch-indicator"></div>
        </div>
        
        {/* Current position indicator */}
        <div
          className={`absolute top-0 h-8 w-1 rounded shadow-lg transition-colors ${
            isInTune ? "bg-in-tune" : "bg-white"
          }`}
          style={{ left: `${precisionPosition}%` }}
          data-testid="precision-indicator"
        />
        
        {/* Center marker and label */}
        <div className="absolute top-0 left-1/2 transform -translate-x-1/2 h-8 w-0.5 bg-white opacity-75"></div>
        <div className="absolute -top-6 left-1/2 transform -translate-x-1/2 text-xs font-medium">
          IN TUNE
        </div>
        
        {/* Scale labels */}
        <div className="flex justify-between text-xs text-muted-foreground mt-1">
          <span>-25¢</span>
          <span>0¢</span>
          <span>+25¢</span>
        </div>
      </div>
    </div>
  );
}
