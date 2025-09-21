import { useState, useEffect, useMemo } from "react";
import { PrecisionScroll } from "@/components/tuner/precision-scroll";
import { NoteScroll } from "@/components/tuner/note-scroll";
import { ParticleSystem } from "@/components/tuner/particle-system";
import { AdBanner } from "@/components/tuner/ad-banner";
import { useAudioProcessor } from "@/hooks/use-audio-processor";
import { usePitchDetector } from "@/hooks/use-pitch-detector";
import { useTunerSettings } from "@/hooks/use-tuner-settings";

export default function TunerPage() {
  // All hooks must be called at the top level in consistent order
  const { settings } = useTunerSettings();
  const { audioStream, permissionGranted, requestPermission, isListening } = useAudioProcessor();
  const { currentNote, centsOffset, confidence, frequency } = usePitchDetector(audioStream, settings);


  // useEffect must be called after all other hooks in consistent order
  useEffect(() => {
    // Automatically request microphone permission on app load
    if (!permissionGranted) {
      requestPermission();
    }
  }, [permissionGranted, requestPermission]);

  // Computed values after all hooks
  const isInTune = Math.abs(centsOffset) <= 2;

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground p-8 relative overflow-hidden mobile-optimized mobile-text-unselectable">
      {/* Enhanced particle system with tuning-responsive visual feedback */}
      <ParticleSystem
        centsOffset={centsOffset}
        confidence={confidence}
        isInTune={isInTune}
        currentNote={currentNote?.name}
      />
      
      {/* Minimal dual-scroll interface */}
      <div className="w-full max-w-4xl space-y-8 relative z-10 mobile-scroll-container">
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
          className={`fixed-central-pin mobile-optimized ${isInTune ? 'in-tune-pin' : ''} ${currentNote ? 'note-detected' : ''}`} 
          data-testid="central-pin"
        >
          <div className="pin-indicator" />
          <div className="pin-glow" />
        </div>
      </div>
      
      {/* Ad Banner - positioned at bottom of interface */}
      <div className="fixed bottom-0 left-0 right-0 z-15 mobile-optimized" style={{ paddingBottom: 'var(--safe-area-inset-bottom)' }}>
        <AdBanner 
          adSlot="tuner-bottom-banner"
          adFormat="auto"
          enableLazyLoad={true}
          className="max-w-4xl mx-auto"
        />
      </div>
      
      {/* Subtle status indicator at bottom - repositioned above ad */}
      {confidence > 0.3 && (
        <div className="fixed bottom-20 left-1/2 transform -translate-x-1/2 z-20 mobile-optimized" style={{ marginBottom: 'calc(var(--safe-area-inset-bottom) + 1rem)' }}>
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
