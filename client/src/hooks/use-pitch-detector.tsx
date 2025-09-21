import { useState, useEffect, useRef } from "react";
import { detectPitchWithTracking, resetHypothesisTracker } from "@/lib/audio/pitch-detection";
import { frequencyToNote } from "@/lib/audio/note-mapping";
import { TunerSettings } from "@shared/schema";

interface PitchData {
  currentNote: { name: string; octave: number } | null;
  centsOffset: number;
  confidence: number;
  frequency: number;
  harmonicStrength?: number;
  cepstralConfidence?: number;
  phaseRefined?: boolean;
}

// Professional pitch detection with battle-tested algorithms:
// - Harmonic Product Spectrum (HPS) for octave error rejection
// - Cepstral Veto for subharmonic detection
// - Phase refinement with Quinn's Second Estimator
// - Multi-hypothesis tracking with α-β filtering
// - Onset/transient detection for guitar plucks
// - Enhanced confidence scoring

export function usePitchDetector(audioStream: MediaStream | null, settings: TunerSettings): PitchData {
  const [pitchData, setPitchData] = useState<PitchData>({
    currentNote: null,
    centsOffset: 0,
    confidence: 0,
    frequency: 0,
  });

  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationFrameRef = useRef<number>();

  useEffect(() => {
    if (!audioStream) {
      // Reset professional hypothesis tracker when audio stream is lost
      resetHypothesisTracker();
      return;
    }

    const initializeAudio = async () => {
      try {
        const audioContext = new AudioContext({ sampleRate: 44100 });
        const analyser = audioContext.createAnalyser();
        const source = audioContext.createMediaStreamSource(audioStream);
        
        analyser.fftSize = 2048;
        analyser.smoothingTimeConstant = 0.1; // Optimized for professional detection
        source.connect(analyser);

        audioContextRef.current = audioContext;
        analyserRef.current = analyser;

        startProfessionalPitchDetection();
      } catch (error) {
        console.error("Failed to initialize audio context:", error);
      }
    };

    initializeAudio();

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
    };
  }, [audioStream]);

  const startProfessionalPitchDetection = () => {
    if (!analyserRef.current) return;

    const analyser = analyserRef.current;
    const bufferLength = analyser.fftSize;
    const dataArray = new Float32Array(bufferLength);

    const detectLoop = () => {
      analyser.getFloatTimeDomainData(dataArray);
      
      // Use professional-grade detection with all sophisticated algorithms
      const pitchResult = detectPitchWithTracking(dataArray, analyserRef.current!.context.sampleRate);
      
      processProfessionalPitchResult(pitchResult);
      
      animationFrameRef.current = requestAnimationFrame(detectLoop);
    };

    detectLoop();
  };

  const processProfessionalPitchResult = (pitchResult: { frequency: number; confidence: number; harmonicStrength?: number; cepstralConfidence?: number; phaseRefined?: boolean }) => {
    // Apply noise gate from settings
    if (pitchResult.frequency <= 0 || pitchResult.confidence < settings.noiseGate) {
      setPitchData({
        currentNote: null,
        centsOffset: 0,
        confidence: pitchResult.confidence,
        frequency: 0,
        harmonicStrength: pitchResult.harmonicStrength,
        cepstralConfidence: pitchResult.cepstralConfidence,
        phaseRefined: pitchResult.phaseRefined,
      });
      return;
    }

    // Convert frequency to note with high precision
    const noteData = frequencyToNote(pitchResult.frequency, settings.referenceA);
    
    setPitchData({
      currentNote: { name: noteData.name, octave: noteData.octave },
      centsOffset: noteData.cents,
      confidence: pitchResult.confidence,
      frequency: pitchResult.frequency,
      harmonicStrength: pitchResult.harmonicStrength,
      cepstralConfidence: pitchResult.cepstralConfidence,
      phaseRefined: pitchResult.phaseRefined,
    });
  };

  // Professional pitch detection handles all stability and tracking internally
  // No need for additional processing - the sophisticated algorithms handle:
  // - Multi-hypothesis tracking with α-β filtering
  // - Harmonic consistency validation
  // - Cepstral octave error rejection
  // - Phase refinement for sub-Hz precision
  // - Onset detection for guitar plucks

  return pitchData;
}