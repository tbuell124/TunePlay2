interface PrecisionScrollProps {
  centsOffset: number;
  isInTune: boolean;
  confidence: number;
}

export function PrecisionScroll({ centsOffset, isInTune, confidence }: PrecisionScrollProps) {
  // Convert cents to scroll position (fast movement)
  const scrollPosition = (centsOffset / 50) * 100; // -50 to +50 cents range
  
  // Create scale marks for precision
  const scaleMarks = [];
  for (let i = -50; i <= 50; i += 5) {
    const isMainMark = i % 10 === 0;
    const isCenterMark = i === 0;
    scaleMarks.push({
      position: ((i + 50) / 100) * 100,
      value: i,
      isMainMark,
      isCenterMark
    });
  }

  return (
    <div className="precision-scroll-container mobile-scroll-container mobile-optimized" data-testid="precision-scroll">
      {/* Background track */}
      <div className="precision-track mobile-optimized">
        {/* Gradient background */}
        <div className="precision-gradient" />
        
        {/* Scale marks */}
        <div className="precision-scale">
          {scaleMarks.map((mark) => (
            <div
              key={mark.value}
              className={`scale-mark ${mark.isMainMark ? 'main-mark' : 'minor-mark'} ${mark.isCenterMark ? 'center-mark' : ''}`}
              style={{ left: `${mark.position}%` }}
            >
              {mark.isMainMark && (
                <span className="scale-label">{mark.value}¢</span>
              )}
            </div>
          ))}
        </div>
        
        {/* Moving content */}
        <div 
          className="precision-content mobile-optimized"
          style={{ 
            opacity: confidence > 0.3 ? 1 : 0.3
          }}
        >
          {/* Precision indicators */}
          <div 
            className="precision-indicators"
            style={{
              transform: `translateX(${-scrollPosition / 2}%)`, // Adjusted for 200% width container
              transition: 'transform 120ms linear', // Fast precision movement
              willChange: 'transform'
            }}
          >
            {Array.from({ length: 201 }, (_, i) => {
              const value = i - 100;
              const isInTuneRange = Math.abs(value) <= 2;
              return (
                <div
                  key={value}
                  className={`precision-tick ${isInTuneRange ? 'in-tune-tick' : ''}`}
                  style={{ left: `${(value + 100) / 2}%` }}
                />
              );
            })}
          </div>
        </div>
      </div>
      
      {/* Central pin removed - will be handled by main tuner page */}
    </div>
  );
}