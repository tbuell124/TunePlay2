import React from 'react';
import {ENABLE_PERF_TELEMETRY} from '../config/performance';
import {usePerformanceTelemetry} from '../hooks/usePerformanceTelemetry';

type PerformanceTelemetryProps = {
  enabled?: boolean;
};

const PerformanceTelemetry: React.FC<PerformanceTelemetryProps> = ({
  enabled = ENABLE_PERF_TELEMETRY
}) => {
  usePerformanceTelemetry(enabled);
  return null;
};

export default PerformanceTelemetry;
