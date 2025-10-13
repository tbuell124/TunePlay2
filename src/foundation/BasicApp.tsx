import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import DualWheelTuner from './components/DualWheelTuner';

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

// The tuner surface now renders the dual-wheel Skia experience so our designers can
// iterate on lighting and motion while still exposing the essential readouts below.
const TunerScreen: React.FC<{ state: FakeTunerSnapshot; onStop: () => void }> = ({
  state,
  onStop
}) => {
  const energyFill = `${Math.min(1, Math.max(0, state.energy)) * 100}%`;
  const statusText = state.locked ? 'Locked in tune' : 'Align the wheels';
  const tint = getStateTint(state.cents, state.locked);

  return (
    <ScrollView
      contentContainerStyle={styles.tunerScroll}
      style={styles.tunerContainer}
      testID="foundation-tuner"
    >
      <Text style={styles.sectionLabel}>Listening</Text>
      <Text style={[styles.noteValue, { color: tint.primary }]}>{state.note}</Text>
      <Text style={styles.frequencyLabel}>{state.frequency.toFixed(2)} Hz</Text>

      <View style={styles.wheelWrapper}>
        <DualWheelTuner
          note={state.note}
          cents={state.cents}
          energy={state.energy}
          locked={state.locked}
        />
      </View>

      <View style={styles.readoutRow}>
        <Text style={styles.readoutLabel}>Cents</Text>
        <Text style={[styles.centsValue, { color: tint.primary }]}>
          {state.cents >= 0 ? '+' : ''}
          {state.cents}¢
        </Text>
      </View>

      <View style={styles.readoutRow}>
        <Text style={styles.readoutLabel}>Signal</Text>
        <View style={styles.energyTrack}>
          <View style={[styles.energyFill, { width: energyFill, backgroundColor: tint.secondary }]} />
        </View>
      </View>

      <Text style={[styles.statusText, { color: tint.primary }]}>{statusText}</Text>

      <Pressable style={styles.secondaryButton} onPress={onStop} accessibilityRole="button">
        <Text style={styles.secondaryButtonLabel}>Stop listening</Text>
      </Pressable>
    </ScrollView>
  );
};

const getStateTint = (cents: number, locked: boolean) => {
  if (locked) {
    return { primary: '#31FF9F', secondary: '#31FF9F' };
  }
  const abs = Math.abs(cents);
  if (abs > 15) {
    return { primary: '#FF7060', secondary: '#FF7060' };
  }
  if (abs > 5) {
    return { primary: '#FFB050', secondary: '#FFB050' };
  }
  return { primary: '#F2FF6A', secondary: '#F2FF6A' };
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
    backgroundColor: '#03070F'
  },
  tunerScroll: {
    paddingHorizontal: 24,
    paddingVertical: 32,
    alignItems: 'center',
    gap: 20
  },
  noteValue: {
    fontSize: 68,
    fontWeight: '800',
    letterSpacing: 2,
    color: '#F5FBFF'
  },
  frequencyLabel: {
    fontSize: 20,
    color: '#9EB6DD'
  },
  wheelWrapper: {
    marginVertical: 12,
    borderRadius: 200,
    padding: 12,
    backgroundColor: 'rgba(8, 14, 26, 0.9)',
    borderWidth: 1,
    borderColor: 'rgba(80, 120, 180, 0.2)'
  },
  readoutRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12
  },
  readoutLabel: {
    fontSize: 16,
    color: '#8BA5CC',
    letterSpacing: 1.2
  },
  centsValue: {
    fontSize: 26,
    fontWeight: '700',
    color: '#F5FBFF'
  },
  energyTrack: {
    width: 180,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#0B1526',
    overflow: 'hidden'
  },
  energyFill: {
    height: '100%',
    backgroundColor: '#56B6FF'
  },
  statusText: {
    fontSize: 18,
    marginTop: 18,
    letterSpacing: 1.2,
    textTransform: 'uppercase'
  },
  secondaryButton: {
    marginTop: 28,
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
