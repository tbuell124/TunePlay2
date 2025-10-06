import React from 'react';
import Svg, {
  Defs,
  LinearGradient,
  Stop,
  Circle,
  Path,
  G,
  RadialGradient,
  ClipPath,
  Rect
} from 'react-native-svg';

export type TunePlayMarkProps = {
  /**
   * Overall square size in logical pixels. The vector is built to scale cleanly at any resolution.
   */
  size?: number;
};

const TunePlayMark: React.FC<TunePlayMarkProps> = ({ size = 200 }) => (
  <Svg
    width={size}
    height={size}
    viewBox="0 0 200 200"
    // Accessibility hint so screen readers describe the logo instead of reading path data.
    accessibilityRole="image"
    accessibilityLabel="TunePlay crystalline resonance emblem"
  >
    <Defs>
      {/* Primary aurora gradient used for the background orb. */}
      <RadialGradient id="orb" cx="50%" cy="45%" r="70%">
        <Stop offset="0%" stopColor="#3EF7FF" stopOpacity="0.95" />
        <Stop offset="45%" stopColor="#38A0FF" stopOpacity="0.85" />
        <Stop offset="85%" stopColor="#1D0F40" stopOpacity="0.9" />
        <Stop offset="100%" stopColor="#05030F" stopOpacity="1" />
      </RadialGradient>
      {/* Thin rim highlight to emulate a lens flare. */}
      <LinearGradient id="rim" x1="0%" y1="10%" x2="100%" y2="90%">
        <Stop offset="0%" stopColor="#7CFFFA" stopOpacity="0.4" />
        <Stop offset="45%" stopColor="#9DF9FF" stopOpacity="0.1" />
        <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.5" />
      </LinearGradient>
      {/* Spectral trail gradient for the stylised string. */}
      <LinearGradient id="trail" x1="0%" y1="0%" x2="100%" y2="0%">
        <Stop offset="0%" stopColor="#F6F3FF" stopOpacity="0.0" />
        <Stop offset="20%" stopColor="#E9E2FF" stopOpacity="0.35" />
        <Stop offset="50%" stopColor="#CBB7FF" stopOpacity="0.65" />
        <Stop offset="100%" stopColor="#9166FF" stopOpacity="0.95" />
      </LinearGradient>
      {/* Clip path to softly trim the particle shards. */}
      <ClipPath id="shardClip">
        <Circle cx="100" cy="100" r="86" />
      </ClipPath>
    </Defs>

    {/* Outer background orb. */}
    <Circle cx="100" cy="100" r="88" fill="url(#orb)" />

    {/* Subtle rim highlight. */}
    <Circle cx="100" cy="100" r="88" stroke="url(#rim)" strokeWidth="2" fill="none" />

    {/* Resonant tuning string. */}
    <Path
      d="M32 118 C 62 104, 78 64, 112 66 C 132 68, 156 90, 172 128"
      stroke="url(#trail)"
      strokeWidth="6"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
      opacity="0.9"
    />

    {/* Focal lock glyph composed of layered polygons. */}
    <G transform="translate(100 98) rotate(-8)">
      <Path
        d="M0 -38 L18 -12 L8 12 L-8 12 L-18 -12 Z"
        fill="#F0EBFF"
        opacity="0.9"
      />
      <Path d="M0 -22 L10 -6 L4 6 L-4 6 L-10 -6 Z" fill="#725CFF" opacity="0.85" />
      <Circle cx="0" cy="0" r="6" fill="#0C0920" opacity="0.9" />
      <Circle cx="0" cy="0" r="2.6" fill="#71F8FF" opacity="0.95" />
    </G>

    {/* Shimmering shards hinting at harmonic overtones. */}
    <G clipPath="url(#shardClip)" opacity="0.55">
      <Path d="M54 40 L62 68 L42 78 Z" fill="#55F8FF" opacity="0.7" />
      <Path d="M150 52 L162 82 L138 92 Z" fill="#7C72FF" opacity="0.65" />
      <Path d="M134 150 L148 176 L118 172 Z" fill="#50F0FF" opacity="0.5" />
      <Path d="M46 148 L70 170 L40 174 Z" fill="#7A68FF" opacity="0.55" />
      <Path d="M94 24 L104 50 L82 58 Z" fill="#63D8FF" opacity="0.75" />
    </G>

    {/* Inner halo indicating perfect pitch lock. */}
    <Circle cx="100" cy="100" r="46" stroke="#9EF7FF" strokeWidth="1.6" opacity="0.55" />

    {/* Fine grid to hint at calibration precision. */}
    <G opacity="0.12">
      <Rect x="56" y="56" width="88" height="88" fill="none" stroke="#F8FBFF" strokeWidth="0.6" />
      <Path d="M100 52 V148" stroke="#F8FBFF" strokeWidth="0.5" />
      <Path d="M52 100 H148" stroke="#F8FBFF" strokeWidth="0.5" />
    </G>
  </Svg>
);

export default TunePlayMark;
