import { useRef } from 'react';

interface PrecisionScrollProps {
  centsOffset: number;
  isInTune: boolean;
  confidence: number;
}

export function PrecisionScroll({ centsOffset, isInTune, confidence }: PrecisionScrollProps) {
  return (
    <div 
      className="precision-scroll-container mobile-optimized"
      data-testid="precision-scroll"
    >
      {/* Simple center tick system for in-tune feedback */}
      <div className="flex items-center justify-center h-full">
        <div 
          className={`w-2 h-16 rounded-full transition-all duration-300 ${
            isInTune && confidence > 0.3
              ? 'bg-primary shadow-lg shadow-primary/50' 
              : 'bg-muted'
          }`}
          data-testid="center-tick"
        />
      </div>
    </div>
  );
}