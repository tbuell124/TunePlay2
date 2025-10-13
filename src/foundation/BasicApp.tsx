import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

// Basic representation of microphone permission states. We intentionally keep the
// model tiny so the new foundation is easy to reason about and can be swapped out
// for the real permission workflow later.
type PermissionState = 'unknown' | 'granted';

// Static sample notes that cycle through the common guitar strings so that the
// stripped back UI still feels alive even before we wire the actual DSP layer.
const SAMPLE_NOTES = [
  { name: 'E2', frequency: 82.41 },
  { name: 'A2', frequency: 110.0 },
  { name: 'D3', frequency: 146.83 },
  { name: 'G3', frequency: 196.0 },
  { name: 'B3', frequency: 246.94 },
  { name: 'E4', frequency: 329.63 }
] as const;

// The splash screen runs just long enough for the UI to feel intentional.
const SPLASH_DURATION_MS = 600;

// The simplified tuner snapshot we surface to the UI layer.
type FakeTunerSnapshot = {
  note: string;
  frequency: number;
  cents: number;
  energy: number;
  locked: boolean;
};

// The new BasicApp keeps only three states: splash, permission prompt and tuner.
// Each state is rendered by a plain functional component so future work can bolt
// on additional behaviour incrementally without dealing with legacy globals.
const BasicApp: React.FC = () => {
  const [splashComplete, setSplashComplete] = useState(false);
  const [permission, setPermission] = useState<PermissionState>('unknown');

  // Run a short splash timer so the UI transition feels deliberate.
  useEffect(() => {
    const timer = setTimeout(() => setSplashComplete(true), SPLASH_DURATION_MS);
    return () => clearTimeout(timer);
  }, []);

  const listening = permission === 'granted';
  const tunerState = useFakeTuner(listening);

  if (!splashComplete) {
    return <SplashScreen />;
  }

  if (!listening) {
    return <PermissionScreen onAllow={() => setPermission('granted')} />;
  }

  return <TunerScreen state={tunerState} onStop={() => setPermission('unknown')} />;
};

// Lightweight splash component showing the new TunePlay mark placeholder.
const SplashScreen: React.FC = () => {
  return (
    <View style={styles.splashContainer}>
      <Text style={styles.appTitle}>TunePlay</Text>
      <ActivityIndicator color="#8CC8FF" size="large" style={styles.splashSpinner} />
      <Text style={styles.subtitle}>Preparing ultra-low latency tuning...</Text>
    </View>
  );
};

// Minimal permission screen that lets us simulate the microphone workflow.
const PermissionScreen: React.FC<{ onAllow: () => void }> = ({ onAllow }) => {
  return (
    <View style={styles.permissionContainer}>
      <Text style={styles.sectionLabel}>Microphone access required</Text>
      <Text style={styles.bodyCopy}>
        TunePlay listens through your microphone so we can measure pitch in real time. Tap the
        button below when you are ready to start building the new experience.
      </Text>
      <Pressable style={styles.primaryButton} onPress={onAllow} accessibilityRole="button">
        <Text style={styles.primaryButtonLabel}>Allow microphone</Text>
      </Pressable>
    </View>
  );
};

// The stripped back tuner surface shows the active note, frequency, cents offset
// and a very small energy indicator so designers and engineers have something
// tangible to iterate on.
const TunerScreen: React.FC<{ state: FakeTunerSnapshot; onStop: () => void }> = ({
  state,
  onStop
}) => {
  const detuneRatio = Math.max(-1, Math.min(1, state.cents / 50));
  const pointerTranslate = detuneRatio * 110; // matches half the track width below
  const energyFill = `${Math.min(1, Math.max(0, state.energy)) * 100}%`;
  const statusText = state.locked ? 'Locked in tune' : 'Adjust tuning';

  return (
    <ScrollView
      contentContainerStyle={styles.tunerScroll}
      style={styles.tunerContainer}
      testID="foundation-tuner"
    >
      <Text style={styles.sectionLabel}>Listening</Text>
      <Text style={styles.noteValue}>{state.note}</Text>
      <Text style={styles.frequencyLabel}>{state.frequency.toFixed(2)} Hz</Text>

      <Text style={styles.sectionLabel}>Cents offset</Text>
      <View style={styles.detuneTrack}>
        <View style={styles.detuneCenter} />
        <View
          style={[
            styles.detunePointer,
            state.locked ? styles.detunePointerLocked : undefined,
            { transform: [{ translateX: pointerTranslate }] }
          ]}
        />
      </View>
      <Text style={styles.centsValue}>
        {state.cents >= 0 ? '+' : ''}
        {state.cents} cents
      </Text>

      <Text style={styles.sectionLabel}>Signal energy</Text>
      <View style={styles.energyTrack}>
        <View style={[styles.energyFill, { width: energyFill }]} />
      </View>

      <Text style={[styles.statusText, state.locked && styles.statusLocked]}>{statusText}</Text>

      <Pressable style={styles.secondaryButton} onPress={onStop} accessibilityRole="button">
        <Text style={styles.secondaryButtonLabel}>Stop listening</Text>
      </Pressable>
    </ScrollView>
  );
};

// Simulated tuner logic: we cycle through the sample notes and use a sine wave
// to provide a smooth cents offset. This keeps the UI expressive while the real
// DSP pipeline gets rebuilt.
const useFakeTuner = (listening: boolean): FakeTunerSnapshot => {
  const [noteIndex, setNoteIndex] = useState(0);
  const [cents, setCents] = useState(0);
  const [energy, setEnergy] = useState(0);

  useEffect(() => {
    if (!listening) {
      setNoteIndex(0);
      return;
    }

    const interval = setInterval(() => {
      setNoteIndex((current) => (current + 1) % SAMPLE_NOTES.length);
    }, 2000);

    return () => clearInterval(interval);
  }, [listening]);

  useEffect(() => {
    if (!listening) {
      setCents(0);
      setEnergy(0);
      return;
    }

    const tick = setInterval(() => {
      const now = Date.now() / 480;
      const sine = Math.sin(now);
      setCents(Math.round(sine * 35));
      setEnergy(Math.abs(Math.cos(now)));
    }, 120);

    return () => clearInterval(tick);
  }, [listening]);

  const currentNote = SAMPLE_NOTES[noteIndex];

  return useMemo(() => {
    const locked = Math.abs(cents) <= 3 && energy > 0.6;
    return {
      note: currentNote.name,
      frequency: currentNote.frequency,
      cents,
      energy,
      locked
    };
  }, [currentNote.frequency, currentNote.name, cents, energy]);
};

const styles = StyleSheet.create({
  splashContainer: {
    flex: 1,
    backgroundColor: '#040A16',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 16
  },
  appTitle: {
    fontSize: 42,
    fontWeight: '700',
    letterSpacing: 2,
    color: '#F5FBFF'
  },
  splashSpinner: {
    marginVertical: 12
  },
  subtitle: {
    color: '#C8D7F4',
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 22
  },
  permissionContainer: {
    flex: 1,
    backgroundColor: '#040A16',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 20
  },
  sectionLabel: {
    fontSize: 18,
    fontWeight: '600',
    letterSpacing: 0.6,
    color: '#8CC8FF',
    textTransform: 'uppercase'
  },
  bodyCopy: {
    color: '#EBF1FF',
    textAlign: 'center',
    fontSize: 16,
    lineHeight: 24
  },
  primaryButton: {
    backgroundColor: '#8CC8FF',
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 28
  },
  primaryButtonLabel: {
    color: '#021020',
    fontSize: 16,
    fontWeight: '700'
  },
  tunerContainer: {
    flex: 1,
    backgroundColor: '#040A16'
  },
  tunerScroll: {
    paddingHorizontal: 24,
    paddingVertical: 36,
    alignItems: 'center',
    gap: 18
  },
  noteValue: {
    fontSize: 72,
    fontWeight: '800',
    color: '#F5FBFF'
  },
  frequencyLabel: {
    fontSize: 20,
    color: '#B6C8EE'
  },
  detuneTrack: {
    width: 240,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#0B1B32',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden'
  },
  detuneCenter: {
    position: 'absolute',
    width: 2,
    height: '100%',
    backgroundColor: '#233957'
  },
  detunePointer: {
    width: 6,
    height: '90%',
    borderRadius: 3,
    backgroundColor: '#FF9A62'
  },
  detunePointerLocked: {
    backgroundColor: '#4CF0A4'
  },
  centsValue: {
    fontSize: 24,
    fontWeight: '600',
    color: '#F5FBFF'
  },
  energyTrack: {
    width: 240,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#071427',
    overflow: 'hidden'
  },
  energyFill: {
    height: '100%',
    backgroundColor: '#56B6FF'
  },
  statusText: {
    fontSize: 20,
    color: '#FFB58F'
  },
  statusLocked: {
    color: '#4CF0A4'
  },
  secondaryButton: {
    paddingHorizontal: 28,
    paddingVertical: 12,
    borderRadius: 26,
    borderColor: '#244060',
    borderWidth: 1
  },
  secondaryButtonLabel: {
    color: '#D7E4FF',
    fontSize: 16,
    fontWeight: '600'
  }
});

export default BasicApp;
