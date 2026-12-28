import { useId } from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { useAccent } from '@/state/session';

/** On web, SVG ids are page-wide; a shared id breaks when its first owner is hidden. */
const useGradientId = () => useId().replace(/[^a-zA-Z0-9]/g, '');

/** The DAYFLOW mark: a folded ribbon forming a D. */
export function Logo({ size = 96 }: { size?: number }) {
  const id = useGradientId();
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessibilityLabel="DAYFLOW logo">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#F4F6FF" />
          <Stop offset="0.45" stopColor="#8FA2E8" />
          <Stop offset="1" stopColor="#4B4A9A" />
        </LinearGradient>
      </Defs>
      <Path fill={`url(#${id})`} fillRule="evenodd" d="M28 14 H52 C76 14 92 29 90 49 C88 71 69 86 44 86 H10 L24 62 H47 C58 62 66 56 67 48 C68 40 62 36 52 36 H40 Z" />
      <Path fill="#06070B" opacity={0.28} d="M28 14 L40 36 L24 62 L10 86 L20 46 Z" />
    </Svg>
  );
}

/** Soft flowing ribbons behind the welcome screen. */
export function Waves() {
  const accent = useAccent();
  const id = useGradientId();
  return (
    <Svg style={StyleSheet.absoluteFill} viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice" pointerEvents="none">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={accent.solid} stopOpacity="0" />
          <Stop offset="0.55" stopColor={accent.solid} stopOpacity="0.30" />
          <Stop offset="1" stopColor="#C9D2FF" stopOpacity="0.08" />
        </LinearGradient>
      </Defs>
      <Path fill={`url(#${id})`} opacity={0.7} d="M-20 470 C90 380 190 560 410 380 L410 430 C230 610 100 430 -20 530 Z" />
      <Path fill={`url(#${id})`} opacity={0.45} d="M-20 560 C120 470 220 650 410 500 L410 520 C240 690 110 520 -20 600 Z" />
      <Path stroke={`url(#${id})`} strokeWidth={1.5} fill="none" d="M-20 440 C110 350 210 520 410 340" />
    </Svg>
  );
}

export function Ring({ ratio, size = 56 }: { ratio: number; size?: number }) {
  const accent = useAccent();
  const r = (size - 6) / 2;
  const c = 2 * Math.PI * r;
  return (
    <Svg width={size} height={size}>
      <Circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(196,208,255,0.12)" strokeWidth={5} fill="none" />
      <Circle cx={size / 2} cy={size / 2} r={r} stroke={accent.solid} strokeWidth={5} fill="none" strokeLinecap="round"
        strokeDasharray={`${c * ratio} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} opacity={ratio ? 1 : 0} />
    </Svg>
  );
}

export function CalendarArt({ size = 150 }: { size?: number }) {
  const accent = useAccent();
  return (
    <Svg width={size} height={size} viewBox="0 0 120 120">
      <Path d="M8 76 C20 100 100 96 112 58" stroke={accent.solid} strokeOpacity={0.5} strokeWidth={2} fill="none" />
      <Rect x="28" y="24" width="64" height="68" rx="14" fill={accent.soft} stroke="#C9D2FF" strokeOpacity={0.45} transform="rotate(-8 60 58)" />
      <Rect x="28" y="24" width="64" height="18" rx="9" fill={accent.solid} opacity={0.75} transform="rotate(-8 60 58)" />
      {[0, 1, 2].map((i) => [0, 1].map((j) => (
        <Rect key={`${i}${j}`} x={40 + i * 15} y={52 + j * 15} width="10" height="10" rx="3" fill="#F4F6FF" opacity={i === 1 && j === 1 ? 0.95 : 0.3} transform="rotate(-8 60 58)" />
      )))}
    </Svg>
  );
}
