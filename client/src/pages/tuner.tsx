import { useState, useEffect } from "react";
import { Settings } from "lucide-react";
import { NoteDisplay } from "@/components/tuner/note-display";
import { TuningMeter } from "@/components/tuner/tuning-meter";
import { PrecisionDisplay } from "@/components/tuner/precision-display";
import { TuningStatus } from "@/components/tuner/tuning-status";
import { StringSelector } from "@/components/tuner/string-selector";
import { SettingsModal } from "@/components/tuner/settings-modal";
import { PermissionModal } from "@/components/tuner/permission-modal";
import { EmptyState } from "@/components/tuner/empty-state";
import { useAudioProcessor } from "@/hooks/use-audio-processor";
import { usePitchDetector } from "@/hooks/use-pitch-detector";
import { useTunerSettings } from "@/hooks/use-tuner-settings";

export default function TunerPage() {
  const [showSettings, setShowSettings] = useState(false);
  const [showPermissionModal, setShowPermissionModal] = useState(false);
  const [isAutoMode, setIsAutoMode] = useState(true);
  
  const { settings, updateSettings } = useTunerSettings();
  const { audioStream, permissionGranted, requestPermission, isListening } = useAudioProcessor();
  const { currentNote, centsOffset, confidence, frequency } = usePitchDetector(audioStream, settings);

  useEffect(() => {
    // Check microphone permission on app load
    if (!permissionGranted) {
      const timer = setTimeout(() => setShowPermissionModal(true), 1000);
      return () => clearTimeout(timer);
    }
  }, [permissionGranted]);

  const handlePermissionRequest = async () => {
    setShowPermissionModal(false);
    await requestPermission();
  };

  const toggleMode = () => {
    setIsAutoMode(!isAutoMode);
  };

  const getTuningStatus = () => {
    if (!currentNote || confidence < 0.5) return "No signal detected";
    if (Math.abs(centsOffset) <= 2) return "In Tune";
    if (centsOffset < -2) return "Slightly Flat";
    return "Slightly Sharp";
  };

  const getNeedleRotation = () => {
    // Convert cents to degrees (-45 to +45 degrees for -25 to +25 cents)
    const clampedCents = Math.max(-25, Math.min(25, centsOffset));
    return (clampedCents / 25) * 45;
  };

  const getPrecisionPosition = () => {
    // Convert cents to percentage position (0% to 100% for -25 to +25 cents)
    const clampedCents = Math.max(-25, Math.min(25, centsOffset));
    return ((clampedCents + 25) / 50) * 100;
  };

  if (!permissionGranted && showPermissionModal) {
    return (
      <PermissionModal
        onRequestPermission={handlePermissionRequest}
        onClose={() => setShowPermissionModal(false)}
      />
    );
  }

  const showTunerInterface = isListening && currentNote && confidence >= 0.3;

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      {/* Header - Always visible */}
      <header className="flex items-center justify-between p-4 bg-card border-b border-border">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
            <span className="text-primary-foreground font-bold text-lg">T</span>
          </div>
          <h1 className="text-xl font-semibold">TunePlay</h1>
        </div>
        
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 px-2 py-1 bg-muted rounded-md text-xs text-muted-foreground">
            <span data-testid="reference-freq">A={settings.referenceA}</span>
          </div>
          <div className="flex items-center gap-1 px-2 py-1 bg-muted rounded-md text-xs text-muted-foreground">
            <span data-testid="current-tuning">{settings.tuningPreset.name}</span>
          </div>
          <button
            data-testid="button-settings"
            className="p-2 hover:bg-muted rounded-lg transition-colors"
            onClick={() => setShowSettings(true)}
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </header>

      {showTunerInterface ? (
        <>
          {/* Main Tuner Interface */}
          <main className="flex-1 flex flex-col items-center justify-center p-6 space-y-8">
            <NoteDisplay
              noteName={currentNote.name}
              octave={currentNote.octave}
              frequency={frequency}
            />
            
            <TuningMeter
              needleRotation={getNeedleRotation()}
              isInTune={Math.abs(centsOffset) <= 2}
            />
            
            <PrecisionDisplay
              centsOffset={centsOffset}
              precisionPosition={getPrecisionPosition()}
              isInTune={Math.abs(centsOffset) <= 2}
            />
            
            <TuningStatus
              status={getTuningStatus()}
              confidence={confidence}
            />
          </main>

          {/* Bottom Controls */}
          <footer className="p-4 space-y-4 bg-card border-t border-border">
            <StringSelector
              tuningPreset={settings.tuningPreset}
              selectedString={settings.selectedString}
              onStringSelect={(string) => updateSettings({ selectedString: string })}
              isAutoMode={isAutoMode}
            />
            
            <div className="flex gap-2">
              <button
                data-testid="button-toggle-mode"
                className={`flex-1 h-12 rounded-lg font-medium transition-opacity ${
                  isAutoMode
                    ? "bg-primary text-primary-foreground hover:opacity-90"
                    : "bg-muted text-foreground hover:bg-accent"
                }`}
                onClick={toggleMode}
              >
                {isAutoMode ? "Auto Mode" : "Manual Mode"}
              </button>
              <button
                data-testid="button-tuning-presets"
                className="flex-1 h-12 bg-muted text-foreground rounded-lg font-medium hover:bg-accent transition-colors"
                onClick={() => setShowSettings(true)}
              >
                {settings.tuningPreset.name}
              </button>
            </div>
          </footer>
        </>
      ) : (
        <EmptyState />
      )}

      {showSettings && (
        <SettingsModal
          settings={settings}
          onUpdateSettings={updateSettings}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
}
