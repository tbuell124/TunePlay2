interface TuningStatusProps {
  status: string;
  confidence: number;
}

export function TuningStatus({ status, confidence }: TuningStatusProps) {
  const confidencePercentage = Math.round(confidence * 100);
  const bars = Math.ceil((confidence * 5));

  return (
    <div className="text-center space-y-2" data-testid="tuning-status">
      <div className="text-lg font-medium" data-testid="text-status-message">
        {status}
      </div>
      <div className="flex items-center justify-center gap-2">
        <span className="text-sm text-muted-foreground">Confidence:</span>
        <div className="flex items-center gap-1">
          <div className="frequency-bars" data-testid="confidence-bars">
            {[1, 2, 3, 4, 5].map((bar) => (
              <div
                key={bar}
                className={`frequency-bar ${bar <= bars ? "opacity-100" : "opacity-30"}`}
                style={{ animationPlayState: bar <= bars ? "running" : "paused" }}
              />
            ))}
          </div>
        </div>
        <span className="text-sm font-mono" data-testid="text-confidence-percentage">
          {confidencePercentage}%
        </span>
      </div>
    </div>
  );
}
