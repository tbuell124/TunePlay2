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
    <div className="h-screen w-screen flex flex-col relative overflow-hidden mobile-optimized mobile-text-unselectable">
      {/* Enhanced particle system with tuning-responsive visual feedback */}
      <ParticleSystem
        centsOffset={centsOffset}
        confidence={confidence}
        isInTune={isInTune}
        currentNote={currentNote?.name}
      />
      
      {/* Clean, focused tuning interface */}
      <div className="w-full h-full flex flex-col relative z-10 mobile-scroll-container">
        {/* Main content area - Target Note Display */}
        <div className="flex-1 flex items-center justify-center">
          <NoteScroll
            currentNote={currentNote}
            frequency={frequency}
            confidence={confidence}
          />
        </div>
        
        {/* Tuning Status - +/- indicators below target note */}
        {confidence > 0.3 && (
          <div className="flex-shrink-0 flex items-center justify-center py-8">
            <div className={`text-center transition-all duration-300`}>
              <div 
                className={`text-2xl font-bold tracking-wide ${
                  isInTune 
                    ? 'text-primary' 
                    : 'text-muted-foreground'
                }`}
                data-testid="tuning-status"
                style={{ fontSize: 'clamp(1.5rem, 5vw, 2.5rem)' }}
              >
                {isInTune ? 'IN TUNE' : `${Math.round(centsOffset)}¢ ${centsOffset > 0 ? 'SHARP' : 'FLAT'}`}
              </div>
            </div>
          </div>
        )}
        
        {/* Center Tick System - Visual feedback for in-tune state */}
        <div className="flex-shrink-0 h-20 flex items-center justify-center pb-4">
          <PrecisionScroll
            centsOffset={centsOffset}
            isInTune={isInTune}
            confidence={confidence}
          />
        </div>
      </div>
      
      {/* Ad Banner - positioned at bottom of interface */}
      <div className="fixed bottom-0 left-0 right-0 z-15 mobile-optimized" style={{ paddingBottom: 'var(--safe-area-inset-bottom)' }}>
        <AdBanner 
          adSlot="tuner-bottom-banner"
          adFormat="auto"
          enableLazyLoad={true}
          className="w-full"
        />
      </div>
      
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
