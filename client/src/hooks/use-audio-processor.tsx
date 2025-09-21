import { useState, useEffect, useRef } from "react";

export function useAudioProcessor() {
  const [audioStream, setAudioStream] = useState<MediaStream | null>(null);
  const [permissionGranted, setPermissionGranted] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);

  const requestPermission = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
          sampleRate: 44100,
        },
      });

      setAudioStream(stream);
      setPermissionGranted(true);
      setIsListening(true);

      // Set up audio context and analyser
      const audioContext = new AudioContext({ sampleRate: 44100 });
      const analyser = audioContext.createAnalyser();
      const source = audioContext.createMediaStreamSource(stream);
      
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.3;
      source.connect(analyser);

      audioContextRef.current = audioContext;
      analyserRef.current = analyser;

    } catch (error) {
      console.error("Failed to get microphone permission:", error);
      setPermissionGranted(false);
      setIsListening(false);
    }
  };

  const stopListening = () => {
    if (audioStream) {
      audioStream.getTracks().forEach(track => track.stop());
      setAudioStream(null);
      setIsListening(false);
    }
    
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
      analyserRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      stopListening();
    };
  }, []);

  return {
    audioStream,
    permissionGranted,
    isListening,
    requestPermission,
    stopListening,
    audioContext: audioContextRef.current,
    analyser: analyserRef.current,
  };
}
