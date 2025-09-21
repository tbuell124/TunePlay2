import { useState, useEffect, useRef } from "react";
import { detectPitch } from "@/lib/audio/pitch-detection";
import { frequencyToNote } from "@/lib/audio/note-mapping";
import { TunerSettings } from "./use-tuner-settings";

interface PitchData {
  currentNote: { name: string; octave: number } | null;
  centsOffset: number;
  confidence: number;
  frequency: number;
}

interface DetectionFrame {
  frequency: number;
  confidence: number;
  noteName: string;
  noteOctave: number;
  cents: number;
  timestamp: number;
}

interface StabilityState {
  lockedNote: { name: string; octave: number } | null;
  lockedFrequency: number;
  smoothedFrequency: number;
  smoothedConfidence: number;
  detectionBuffer: DetectionFrame[];
  consecutiveFrames: number;
  lastSignificantChange: number;
}

// Stability configuration constants
const DETECTION_BUFFER_SIZE = 6; // Frames to validate consistency
const LOCK_CONFIDENCE_THRESHOLD = 0.65; // High confidence to lock onto note
const UNLOCK_CONFIDENCE_THRESHOLD = 0.35; // Lower threshold to unlock
const FREQUENCY_SMOOTHING_FACTOR = 0.25; // EMA smoothing for frequency
const CONFIDENCE_SMOOTHING_FACTOR = 0.4; // EMA smoothing for confidence
const MIN_FREQUENCY_CHANGE = 8; // Hz threshold for significant change
const MIN_CONSECUTIVE_FRAMES = 4; // Frames needed to change locked note
const STABILITY_TIMEOUT = 200; // ms - min time between note changes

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
  
  // Stability state tracking
  const stabilityRef = useRef<StabilityState>({
    lockedNote: null,
    lockedFrequency: 0,
    smoothedFrequency: 0,
    smoothedConfidence: 0,
    detectionBuffer: [],
    consecutiveFrames: 0,
    lastSignificantChange: 0,
  });

  useEffect(() => {
    if (!audioStream) {
      // Reset stability state when audio stream is lost
      stabilityRef.current = {
        lockedNote: null,
        lockedFrequency: 0,
        smoothedFrequency: 0,
        smoothedConfidence: 0,
        detectionBuffer: [],
        consecutiveFrames: 0,
        lastSignificantChange: 0,
      };
      return;
    }

    const initializeAudio = async () => {
      try {
        const audioContext = new AudioContext({ sampleRate: 44100 });
        const analyser = audioContext.createAnalyser();
        const source = audioContext.createMediaStreamSource(audioStream);
        
        analyser.fftSize = 2048;
        analyser.smoothingTimeConstant = 0.2; // Reduced for more responsive detection
        source.connect(analyser);

        audioContextRef.current = audioContext;
        analyserRef.current = analyser;

        startStablePitchDetection();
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

  const startStablePitchDetection = () => {
    if (!analyserRef.current) return;

    const analyser = analyserRef.current;
    const bufferLength = analyser.fftSize;
    const dataArray = new Float32Array(bufferLength);

    const detectLoop = () => {
      analyser.getFloatTimeDomainData(dataArray);
      
      const rawPitch = detectPitch(dataArray, analyserRef.current!.context.sampleRate);
      const currentTime = Date.now();
      
      processStablePitchDetection(rawPitch, currentTime);
      
      animationFrameRef.current = requestAnimationFrame(detectLoop);
    };

    detectLoop();
  };

  const processStablePitchDetection = (rawPitch: { frequency: number; confidence: number }, currentTime: number) => {
    const stability = stabilityRef.current;
    
    // Apply exponential moving average smoothing
    if (stability.smoothedFrequency === 0) {
      stability.smoothedFrequency = rawPitch.frequency;
      stability.smoothedConfidence = rawPitch.confidence;
    } else {
      stability.smoothedFrequency = (1 - FREQUENCY_SMOOTHING_FACTOR) * stability.smoothedFrequency + 
                                   FREQUENCY_SMOOTHING_FACTOR * rawPitch.frequency;
      stability.smoothedConfidence = (1 - CONFIDENCE_SMOOTHING_FACTOR) * stability.smoothedConfidence + 
                                    CONFIDENCE_SMOOTHING_FACTOR * rawPitch.confidence;
    }

    // Check if signal is strong enough for detection
    const effectiveConfidence = stability.smoothedConfidence;
    const effectiveFrequency = stability.smoothedFrequency;
    
    if (effectiveFrequency <= 0 || effectiveConfidence < settings.noiseGate) {
      // Weak signal - gradually unlock if we had a locked note
      if (stability.lockedNote && effectiveConfidence < UNLOCK_CONFIDENCE_THRESHOLD) {
        stability.consecutiveFrames = 0;
        stability.detectionBuffer = [];
        
        // Only unlock after sustained low confidence
        if (stability.detectionBuffer.length === 0) {
          stability.lockedNote = null;
          stability.lockedFrequency = 0;
          
          setPitchData({
            currentNote: null,
            centsOffset: 0,
            confidence: effectiveConfidence,
            frequency: effectiveFrequency,
          });
        }
      }
      return;
    }

    // Strong signal detected - process note detection
    const noteData = frequencyToNote(effectiveFrequency, settings.referenceA);
    const currentFrame: DetectionFrame = {
      frequency: effectiveFrequency,
      confidence: effectiveConfidence,
      noteName: noteData.name,
      noteOctave: noteData.octave,
      cents: noteData.cents,
      timestamp: currentTime,
    };

    // Add to detection buffer
    stability.detectionBuffer.push(currentFrame);
    if (stability.detectionBuffer.length > DETECTION_BUFFER_SIZE) {
      stability.detectionBuffer.shift();
    }

    // Determine if we should lock onto this note or change locked note
    const shouldUpdateDisplay = processNoteStability(stability, currentFrame, currentTime);
    
    if (shouldUpdateDisplay) {
      // Update the display with the stable detection
      const displayNote = stability.lockedNote;
      const displayFrequency = stability.lockedFrequency || effectiveFrequency;
      const displayNoteData = frequencyToNote(displayFrequency, settings.referenceA);
      
      setPitchData({
        currentNote: displayNote,
        centsOffset: displayNoteData.cents,
        confidence: effectiveConfidence,
        frequency: displayFrequency,
      });
    }
  };

  const processNoteStability = (stability: StabilityState, currentFrame: DetectionFrame, currentTime: number): boolean => {
    const { noteName, noteOctave, frequency, confidence } = currentFrame;
    const currentNoteKey = `${noteName}${noteOctave}`;
    const lockedNoteKey = stability.lockedNote ? `${stability.lockedNote.name}${stability.lockedNote.octave}` : null;

    // If no note is currently locked
    if (!stability.lockedNote) {
      // Check if we have enough consistent detections to lock onto this note
      if (confidence >= LOCK_CONFIDENCE_THRESHOLD) {
        const consistentFrames = countConsistentFrames(stability.detectionBuffer, noteName, noteOctave);
        
        if (consistentFrames >= MIN_CONSECUTIVE_FRAMES) {
          // Lock onto this note
          stability.lockedNote = { name: noteName, octave: noteOctave };
          stability.lockedFrequency = frequency;
          stability.lastSignificantChange = currentTime;
          stability.consecutiveFrames = consistentFrames;
          return true;
        }
      }
      return false;
    }

    // We have a locked note - check if we should change it
    const frequencyDifference = Math.abs(frequency - stability.lockedFrequency);
    const isSameNote = currentNoteKey === lockedNoteKey;
    const hasSignificantFrequencyChange = frequencyDifference > MIN_FREQUENCY_CHANGE;
    const timeSinceLastChange = currentTime - stability.lastSignificantChange;
    
    // If it's the same note, update the locked frequency slightly for fine-tuning
    if (isSameNote && !hasSignificantFrequencyChange) {
      // Smooth update of locked frequency for fine-tuning display
      stability.lockedFrequency = (0.9 * stability.lockedFrequency) + (0.1 * frequency);
      return true;
    }

    // Different note detected - check if we should switch
    if (!isSameNote || hasSignificantFrequencyChange) {
      // Require higher confidence and consistency to switch away from locked note
      const requiredConfidence = LOCK_CONFIDENCE_THRESHOLD + 0.1; // Higher threshold for switching
      const consistentFrames = countConsistentFrames(stability.detectionBuffer, noteName, noteOctave);
      
      const shouldSwitch = 
        confidence >= requiredConfidence &&
        consistentFrames >= MIN_CONSECUTIVE_FRAMES &&
        timeSinceLastChange >= STABILITY_TIMEOUT;

      if (shouldSwitch) {
        // Switch to new note
        stability.lockedNote = { name: noteName, octave: noteOctave };
        stability.lockedFrequency = frequency;
        stability.lastSignificantChange = currentTime;
        stability.consecutiveFrames = consistentFrames;
        return true;
      }
      
      // Not enough evidence to switch - keep current locked note
      return false;
    }

    return false;
  };

  const countConsistentFrames = (buffer: DetectionFrame[], targetName: string, targetOctave: number): number => {
    if (buffer.length === 0) return 0;
    
    let consecutiveCount = 0;
    const targetKey = `${targetName}${targetOctave}`;
    
    // Count consecutive frames from the end that match the target note
    for (let i = buffer.length - 1; i >= 0; i--) {
      const frameKey = `${buffer[i].noteName}${buffer[i].noteOctave}`;
      if (frameKey === targetKey && buffer[i].confidence >= LOCK_CONFIDENCE_THRESHOLD) {
        consecutiveCount++;
      } else {
        break;
      }
    }
    
    return consecutiveCount;
  };

  return pitchData;
}