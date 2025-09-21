import { useEffect, useMemo } from "react";
import { PrecisionScroll } from "@/components/tuner/precision-scroll";
import { NoteScroll } from "@/components/tuner/note-scroll";
import { useAudioProcessor } from "@/hooks/use-audio-processor";
import { usePitchDetector } from "@/hooks/use-pitch-detector";
import { useTunerSettings } from "@/hooks/use-tuner-settings";

// Particle component for ambient floating particles
function ParticleSystem({ confidence, isInTune }: { confidence: number; isInTune: boolean }) {
  const particles = useMemo(() => {
    const particleCount = 30;
    return Array.from({ length: particleCount }, (_, i) => ({
      id: i,
      size: Math.random() < 0.3 ? 'large' : Math.random() < 0.6 ? 'medium' : 'small',
      left: Math.random() * 100,
      delay: Math.random() * 8,
      duration: 8 + Math.random() * 6,
      isAudioReactive: Math.random() < 0.3, // 30% of particles are audio-reactive
    }));
  }, []);

  return (
    <div className="particles-container">
      {particles.map((particle) => (
        <div
          key={particle.id}
          className={`particle ${particle.size} ${particle.isAudioReactive && confidence > 0.3 ? 'audio-reactive-particle' : ''}`}
          style={{
            left: `${particle.left}%`,
            animationDelay: `${particle.delay}s`,
            animationDuration: `${particle.duration}s`,
            opacity: particle.isAudioReactive && confidence > 0.5 ? 0.8 : 0.4,
          }}
        />
      ))}
    </div>
  );
}

export default function TunerPage() {
  const { settings } = useTunerSettings();
  const { audioStream, permissionGranted, requestPermission, isListening } = useAudioProcessor();
  const { currentNote, centsOffset, confidence, frequency } = usePitchDetector(audioStream, settings);

  useEffect(() => {
    // Automatically request microphone permission on app load
    if (!permissionGranted) {
      requestPermission();
    }
  }, [permissionGranted, requestPermission]);

  const isInTune = Math.abs(centsOffset) <= 2;

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground p-8 relative overflow-hidden">
      {/* Particle system for ambient background effects */}
      <ParticleSystem confidence={confidence} isInTune={isInTune} />
      
      {/* Minimal dual-scroll interface */}
      <div className="w-full max-w-4xl space-y-8 relative z-10">
        {/* Top scroll: Fast-moving precision tuning */}
        <PrecisionScroll
          centsOffset={centsOffset}
          isInTune={isInTune}
          confidence={confidence}
        />
        
        {/* Bottom scroll: Slower-moving note detection */}
        <NoteScroll
          currentNote={currentNote}
          frequency={frequency}
          confidence={confidence}
        />
        
        {/* Single central pin overlaying both scrolls */}
        <div 
          className={`fixed-central-pin ${isInTune ? 'in-tune-pin' : ''} ${currentNote ? 'note-detected' : ''}`} 
          data-testid="central-pin"
        >
          <div className="pin-indicator" />
          <div className="pin-glow" />
        </div>
      </div>
      
      {/* Subtle status indicator at bottom */}
      {confidence > 0.3 && (
        <div className="fixed bottom-8 left-1/2 transform -translate-x-1/2 z-20">
          <div className={`px-6 py-3 rounded-full backdrop-blur-md transition-all duration-300 shadow-lg ${
            isInTune 
              ? 'bg-primary/20 text-primary border border-primary/40 shadow-primary/20' 
              : 'bg-primary/10 text-primary/80 border border-primary/20'
          }`}>
            <span className="text-sm font-medium tracking-wide">
              {isInTune ? 'IN TUNE' : `${Math.round(centsOffset)}¢ ${centsOffset > 0 ? 'SHARP' : 'FLAT'}`}
            </span>
          </div>
        </div>
      )}
      
      {/* Mic permission prompt if needed */}
      {!permissionGranted && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50" data-testid="permission-prompt">
          <div className="bg-card/90 backdrop-blur-xl rounded-2xl p-8 max-w-sm w-full text-center space-y-4">
            <div className="w-16 h-16 bg-primary/20 rounded-full flex items-center justify-center mx-auto">
              <div className="w-8 h-8 bg-primary rounded-full animate-pulse" />
            </div>
            <h3 className="text-lg font-semibold">Microphone Access</h3>
            <p className="text-sm text-muted-foreground">
              Allow microphone access to start tuning
            </p>
            <button
              data-testid="button-allow-microphone"
              className="w-full h-12 bg-primary text-primary-foreground rounded-lg font-medium hover:opacity-90 transition-opacity"
              onClick={requestPermission}
            >
              Enable Microphone
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
