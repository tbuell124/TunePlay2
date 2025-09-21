import { useMemo, useEffect, useRef } from "react";

interface Particle {
  id: number;
  size: 'small' | 'medium' | 'large';
  baseX: number;
  baseY: number;
  initialX: number;
  initialY: number;
  delay: number;
  duration: number;
  isAudioReactive: boolean;
  speed: number;
  direction: number;
}

interface ParticleSystemProps {
  centsOffset: number;
  confidence: number;
  isInTune: boolean;
  currentNote?: string;
}

export function ParticleSystem({ centsOffset, confidence, isInTune, currentNote }: ParticleSystemProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  
  // Generate particles with useMemo for consistent positioning
  const particles = useMemo(() => {
    const particleCount = 40;
    return Array.from({ length: particleCount }, (_, i) => ({
      id: i,
      size: (Math.random() < 0.2 ? 'large' : Math.random() < 0.5 ? 'medium' : 'small') as 'small' | 'medium' | 'large',
      baseX: Math.random() * 100,
      baseY: Math.random() * 100,
      initialX: Math.random() * 100,
      initialY: Math.random() * 100,
      delay: Math.random() * 8,
      duration: 6 + Math.random() * 8,
      isAudioReactive: Math.random() < 0.4, // 40% are audio-reactive
      speed: 0.5 + Math.random() * 1.5,
      direction: Math.random() * 360,
    }));
  }, []);

  // Calculate particle behavior based on tuning state
  const getParticleTransform = (particle: Particle) => {
    const absOffset = Math.abs(centsOffset);
    const tuningFactor = Math.min(absOffset / 50, 1); // Normalize to 0-1 range
    
    // Base position calculations
    let x = particle.baseX;
    let y = particle.baseY;
    
    if (confidence > 0.3) {
      if (isInTune) {
        // In tune: particles converge toward the center and tuning elements
        const convergeFactor = 1 - tuningFactor;
        const centerX = 50;
        const centerY = 30; // Position near tuning elements
        
        x = particle.baseX + (centerX - particle.baseX) * convergeFactor * 0.3;
        y = particle.baseY + (centerY - particle.baseY) * convergeFactor * 0.4;
      } else {
        // Out of tune: particles spread outward from tuning elements
        const spreadFactor = tuningFactor * 2;
        const centerX = 50;
        const centerY = 30;
        
        const deltaX = particle.baseX - centerX;
        const deltaY = particle.baseY - centerY;
        
        x = particle.baseX + deltaX * spreadFactor * 0.5;
        y = particle.baseY + deltaY * spreadFactor * 0.3;
      }
    }
    
    return { x, y };
  };

  // Calculate particle opacity based on state
  const getParticleOpacity = (particle: Particle) => {
    let baseOpacity = 0.4;
    
    if (particle.isAudioReactive && confidence > 0.3) {
      baseOpacity = confidence > 0.7 ? 0.8 : 0.6;
    }
    
    if (isInTune) {
      baseOpacity *= 1.2; // Brighter when in tune
    }
    
    return Math.min(baseOpacity, 1);
  };

  // Calculate particle scale based on tuning accuracy
  const getParticleScale = (particle: Particle) => {
    if (!particle.isAudioReactive) return 1;
    
    const absOffset = Math.abs(centsOffset);
    if (isInTune) {
      return 1.1 + Math.sin(Date.now() * 0.002 + particle.id) * 0.1; // Gentle pulsing when in tune
    } else if (absOffset > 30) {
      return 0.8 + Math.random() * 0.4; // Chaotic sizing when very out of tune
    }
    
    return 1;
  };

  // Update CSS custom properties for global particle behavior
  useEffect(() => {
    if (containerRef.current) {
      const root = document.documentElement;
      
      // Update tuning-responsive CSS variables
      const absOffset = Math.abs(centsOffset);
      const tuningIntensity = Math.min(absOffset / 50, 1);
      
      root.style.setProperty('--tuning-cents', centsOffset.toString());
      root.style.setProperty('--tuning-intensity', tuningIntensity.toString());
      root.style.setProperty('--confidence-level', confidence.toString());
      root.style.setProperty('--is-in-tune', isInTune ? '1' : '0');
    }
  }, [centsOffset, confidence, isInTune]);

  return (
    <div 
      ref={containerRef}
      className="particles-container"
      data-testid="particle-system"
    >
      {particles.map((particle) => {
        const { x, y } = getParticleTransform(particle);
        const opacity = getParticleOpacity(particle);
        const scale = getParticleScale(particle);
        
        return (
          <div
            key={particle.id}
            className={`
              particle 
              ${particle.size} 
              ${particle.isAudioReactive && confidence > 0.3 ? 'audio-reactive-particle' : ''}
              ${isInTune ? 'in-tune-particle' : ''}
              ${confidence > 0.6 ? 'high-confidence-particle' : ''}
            `}
            style={{
              left: `${x}%`,
              top: `${y}%`,
              animationDelay: `${particle.delay}s`,
              animationDuration: `${particle.duration}s`,
              opacity,
              transform: `scale(${scale})`,
              '--particle-direction': `${particle.direction}deg`,
              '--particle-speed': particle.speed.toString(),
            } as React.CSSProperties}
            data-testid={`particle-${particle.id}`}
          />
        );
      })}
      
      {/* Additional audio-reactive elements for enhanced visual feedback */}
      {confidence > 0.5 && (
        <div className="audio-feedback-overlay">
          {/* Center convergence point for in-tune state */}
          {isInTune && (
            <div 
              className="convergence-point"
              style={{
                position: 'absolute',
                left: '50%',
                top: '30%',
                width: '20px',
                height: '20px',
                background: 'radial-gradient(circle, rgba(34, 197, 94, 0.3), transparent)',
                borderRadius: '50%',
                transform: 'translate(-50%, -50%)',
                animation: 'convergencePulse 2s ease-in-out infinite',
              }}
            />
          )}
          
          {/* Spread indicators for out-of-tune state */}
          {!isInTune && Math.abs(centsOffset) > 10 && (
            <div className="spread-indicators">
              {Array.from({ length: 8 }, (_, i) => (
                <div
                  key={i}
                  className="spread-indicator"
                  style={{
                    position: 'absolute',
                    left: '50%',
                    top: '30%',
                    width: '2px',
                    height: '40px',
                    background: 'linear-gradient(to bottom, rgba(34, 197, 94, 0.4), transparent)',
                    transform: `translate(-50%, -50%) rotate(${i * 45}deg) translateY(-${20 + Math.abs(centsOffset) * 0.5}px)`,
                    transformOrigin: 'center bottom',
                    opacity: Math.min(Math.abs(centsOffset) / 50, 0.7),
                    transition: 'all 0.3s ease',
                  }}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default ParticleSystem;