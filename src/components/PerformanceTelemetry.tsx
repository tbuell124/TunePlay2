import React from 'react';
import {usePerformanceTelemetry} from '../hooks/usePerformanceTelemetry';

type PerformanceTelemetryProps = {
  enabled?: boolean;
};

const PerformanceTelemetry: React.FC<PerformanceTelemetryProps> = ({enabled = true}) => {
  usePerformanceTelemetry(enabled);
  return null;
};

export default PerformanceTelemetry;
