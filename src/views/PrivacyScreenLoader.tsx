import React from 'react';
import type { PrivacyScreenProps } from './PrivacyScreen';

const LazyPrivacyScreen = React.lazy(() => import('./PrivacyScreen'));

type PrivacyScreenLoaderProps = PrivacyScreenProps & {
  fallback?: React.ReactNode;
};

const PrivacyScreenLoader: React.FC<PrivacyScreenLoaderProps> = ({ fallback = null, ...props }) => {
  if (!props.visible) {
    return null;
  }

  return (
    <React.Suspense fallback={fallback}>
      <LazyPrivacyScreen {...props} />
    </React.Suspense>
  );
};

export default PrivacyScreenLoader;
