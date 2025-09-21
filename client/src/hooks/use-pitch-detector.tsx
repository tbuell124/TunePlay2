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
    if (!audioStream) return;

    const initializeAudio = async () => {
      try {
        const audioContext = new AudioContext({ sampleRate: 44100 });
        const analyser = audioContext.createAnalyser();
        const source = audioContext.createMediaStreamSource(audioStream);
        
        analyser.fftSize = 2048;
        analyser.smoothingTimeConstant = 0.3;
        source.connect(analyser);

        audioContextRef.current = audioContext;
        analyserRef.current = analyser;

        startPitchDetection();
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

  const startPitchDetection = () => {
    if (!analyserRef.current) return;

    const analyser = analyserRef.current;
    const bufferLength = analyser.fftSize;
    const dataArray = new Float32Array(bufferLength);

    const detectLoop = () => {
      analyser.getFloatTimeDomainData(dataArray);
      
      const pitch = detectPitch(dataArray, analyserRef.current!.context.sampleRate);
      
      if (pitch.frequency > 0 && pitch.confidence > settings.noiseGate) {
        const noteData = frequencyToNote(pitch.frequency, settings.referenceA);
        
        setPitchData({
          currentNote: { name: noteData.name, octave: noteData.octave },
          centsOffset: noteData.cents,
          confidence: pitch.confidence,
          frequency: pitch.frequency,
        });
      } else {
        // Low confidence or no signal
        setPitchData(prev => ({
          ...prev,
          confidence: pitch.confidence,
          frequency: pitch.frequency,
        }));
      }

      animationFrameRef.current = requestAnimationFrame(detectLoop);
    };

    detectLoop();
  };

  return pitchData;
}
