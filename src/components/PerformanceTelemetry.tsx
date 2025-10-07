import React, {useMemo} from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {ENABLE_PERF_TELEMETRY} from '../config/performance';
import {usePerformanceTelemetry} from '../hooks/usePerformanceTelemetry';
import {useAudioTelemetry} from '../hooks/useAudioTelemetry';

type PerformanceTelemetryProps = {
  enabled?: boolean;
};

const PerformanceTelemetry: React.FC<PerformanceTelemetryProps> = ({
  enabled = ENABLE_PERF_TELEMETRY
}) => {
  usePerformanceTelemetry(enabled);
  const samples = useAudioTelemetry(enabled);
  const latest = useMemo(() => (samples.length > 0 ? samples[samples.length - 1] : null), [samples]);

  if (!enabled || !latest) {
    return null;
  }

  return (
    <View pointerEvents="none" style={styles.container}>
      <Text style={styles.title}>Audio Telemetry</Text>
      <Text style={styles.metric}>{`frames ${latest.frames}`}</Text>
      <Text style={styles.metric}>{`latency ${latest.avgLatencyMs.toFixed(1)} ms (max ${latest.maxLatencyMs.toFixed(1)} ms)`}</Text>
      <Text style={styles.metric}>{`processing ${latest.avgProcessingMs.toFixed(1)} ms`}</Text>
      <Text style={styles.metric}>{`confidence ${latest.avgConfidence.toFixed(2)}`}</Text>
      <Text style={styles.metric}>{`cpu ${latest.cpuPercent >= 0 ? latest.cpuPercent.toFixed(1) : '—'} %`}</Text>
      <Text style={styles.metric}>{`memory ${latest.memoryMb >= 0 ? latest.memoryMb.toFixed(1) : '—'} MB`}</Text>
      <Text style={styles.metric}>{`battery ${latest.batteryPercent >= 0 ? latest.batteryPercent.toFixed(0) : '—'} %`}</Text>
      <Text style={styles.metric}>{`thermal ${latest.thermalState >= 0 ? latest.thermalState : '—'}`}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    backgroundColor: '#01060EBB',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 2
  },
  title: {
    color: '#FFFFFF',
    fontWeight: '700',
    marginBottom: 4
  },
  metric: {
    color: '#E3ECFF',
    fontSize: 12
  }
});

export default PerformanceTelemetry;
