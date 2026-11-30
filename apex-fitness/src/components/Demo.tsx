import { useEffect, useState } from "react";
import { EXERCISE_LIBRARY } from "../data";

/* A side-view form guide: a stick figure moving between two key positions.
   It shows the movement pattern for an exercise, not a video of it. */

type P = [number, number];
interface Pose {
  head: P;
  sh: P;
  hip: P;
  knee: P;
  foot: P;
  elbow: P;
  hand: P;
}
const pose = (head: P, sh: P, hip: P, knee: P, foot: P, elbow: P, hand: P): Pose => ({ head, sh, hip, knee, foot, elbow, hand });

const PATTERNS: Record<string, { a: Pose; b: Pose; period: number; bar?: boolean; floor?: number }> = {
  squat: {
    a: pose([50, 14], [50, 26], [50, 52], [52, 72], [52, 90], [58, 38], [66, 34]),
    b: pose([44, 30], [42, 42], [32, 70], [60, 68], [48, 90], [56, 44], [64, 42]),
    period: 2.6,
  },
  lunge: {
    a: pose([50, 14], [50, 26], [50, 52], [52, 72], [52, 90], [46, 40], [46, 54]),
    b: pose([50, 28], [50, 40], [48, 66], [64, 72], [62, 90], [46, 52], [46, 64]),
    period: 2.6,
  },
  hinge: {
    a: pose([50, 14], [50, 26], [50, 52], [51, 72], [51, 90], [52, 40], [52, 54]),
    b: pose([76, 44], [66, 44], [36, 52], [42, 70], [46, 90], [66, 58], [66, 72]),
    period: 3,
  },
  press: {
    a: pose([50, 14], [50, 26], [50, 52], [50, 72], [50, 90], [58, 40], [58, 26]),
    b: pose([48, 14], [50, 26], [50, 52], [50, 72], [50, 90], [56, 16], [54, 2]),
    period: 2.6,
  },
  curl: {
    a: pose([50, 14], [50, 26], [50, 52], [50, 72], [50, 90], [52, 40], [54, 56]),
    b: pose([50, 14], [50, 26], [50, 52], [50, 72], [50, 90], [52, 40], [62, 26]),
    period: 2.4,
  },
  raise: {
    a: pose([50, 14], [50, 26], [50, 52], [50, 72], [50, 90], [53, 40], [54, 54]),
    b: pose([50, 14], [50, 26], [50, 52], [50, 72], [50, 90], [66, 28], [80, 28]),
    period: 2.4,
  },
  row: {
    a: pose([76, 44], [66, 44], [36, 52], [42, 70], [46, 90], [68, 60], [68, 74]),
    b: pose([76, 44], [66, 44], [36, 52], [42, 70], [46, 90], [50, 52], [60, 58]),
    period: 2.4,
  },
  pushup: {
    a: pose([80, 44], [70, 50], [46, 66], [28, 76], [10, 88], [72, 70], [72, 88]),
    b: pose([80, 74], [70, 76], [46, 80], [28, 83], [10, 88], [60, 82], [72, 88]),
    period: 2.4,
    floor: 90,
  },
  chest: {
    a: pose([82, 72], [70, 70], [30, 70], [22, 56], [14, 72], [70, 52], [70, 34]),
    b: pose([82, 72], [70, 70], [30, 70], [22, 56], [14, 72], [64, 66], [70, 58]),
    period: 2.4,
    floor: 76,
  },
  crunch: {
    a: pose([76, 78], [66, 76], [36, 76], [24, 56], [14, 76], [70, 70], [74, 68]),
    b: pose([66, 56], [58, 62], [36, 76], [24, 56], [14, 76], [66, 58], [70, 54]),
    period: 2.2,
    floor: 80,
  },
  plank: {
    a: pose([80, 62], [70, 66], [46, 72], [28, 78], [10, 86], [70, 86], [80, 86]),
    b: pose([80, 60], [70, 64], [46, 69], [28, 77], [10, 86], [70, 86], [80, 86]),
    period: 3.6,
    floor: 90,
  },
  cardio: {
    a: pose([50, 14], [50, 26], [50, 52], [52, 72], [52, 90], [58, 38], [60, 52]),
    b: pose([50, 14], [50, 26], [50, 52], [64, 50], [58, 70], [40, 40], [36, 52]),
    period: 1.2,
  },
  pullup: {
    a: pose([50, 22], [50, 30], [52, 56], [52, 70], [52, 86], [56, 18], [50, 6]),
    b: pose([52, 4], [50, 12], [50, 38], [50, 56], [50, 72], [60, 14], [50, 6]),
    period: 3,
    bar: true,
  },
  calf: {
    a: pose([50, 14], [50, 26], [50, 52], [50, 72], [50, 90], [52, 40], [54, 56]),
    b: pose([50, 8], [50, 20], [50, 46], [50, 66], [50, 84], [52, 34], [54, 50]),
    period: 1.8,
  },
  thrust: {
    a: pose([74, 60], [64, 64], [36, 78], [52, 62], [54, 80], [56, 70], [48, 76]),
    b: pose([74, 60], [64, 64], [38, 60], [52, 60], [54, 80], [56, 70], [48, 66]),
    period: 2.4,
    floor: 82,
  },
  stretch: {
    a: pose([50, 14], [50, 26], [50, 52], [52, 72], [52, 90], [46, 40], [44, 54]),
    b: pose([50, 14], [50, 26], [50, 52], [52, 72], [52, 90], [60, 20], [62, 6]),
    period: 3.2,
  },
};

const PATTERN_FOR: Record<string, keyof typeof PATTERNS> = {
  "Back Squat": "squat", "Front Squat": "squat", "Goblet Squat": "squat", "Jump Squats": "squat", "Deep Squat Hold": "squat", "Leg Press": "squat",
  "Walking Lunges": "lunge", "Bulgarian Split Squat": "lunge", "World's Greatest Stretch": "lunge",
  "Deadlift": "hinge", "Romanian Deadlift": "hinge", "Leg Curl": "hinge",
  "Overhead Press": "press", "Face Pull": "raise", "Lateral Raise": "raise",
  "Dumbbell Curl": "curl", "Hammer Curl": "curl", "Triceps Pushdown": "curl",
  "Bent-Over Row": "row", "Cable Row": "row", "Dumbbell Row": "row", "Lat Pulldown": "pullup",
  "Push-Ups": "pushup", "Triceps Dips": "pushup",
  "Bench Press": "chest", "Incline Dumbbell Press": "chest", "Cable Fly": "chest",
  "Crunches": "crunch", "Russian Twists": "crunch", "Leg Raises": "crunch", "Bird Dog": "plank",
  "Plank": "plank", "Mountain Climbers": "plank", "Thread the Needle": "plank", "Cat-Cow": "plank",
  "Pull-Ups": "pullup",
  "Standing Calf Raise": "calf", "Hip Thrust": "thrust",
  "Burpees": "cardio", "Jump Rope": "cardio", "High Knees": "cardio", "Fast Run": "cardio", "Warm-Up Jog": "cardio", "Skater Hops": "cardio", "Cool-Down Walk": "cardio",
  "90/90 Hip Switch": "stretch",
};

export const hasDemo = (name: string): boolean => name in PATTERN_FOR && EXERCISE_LIBRARY.some((e) => e.name === name);

const lerp = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

export default function Demo({ name, size = 132, animate = true }: { name: string; size?: number; animate?: boolean }) {
  const key = PATTERN_FOR[name];
  const spec = key ? PATTERNS[key] : undefined;
  const [t, setT] = useState(0);

  useEffect(() => {
    if (!spec || !animate) return;
    let raf = 0;
    const start = performance.now();
    const loop = (now: number) => {
      setT((1 - Math.cos((2 * Math.PI * (now - start)) / 1000 / spec.period)) / 2);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [spec, animate]);

  if (!spec) return null;
  const j = (k: keyof Pose) => lerp(spec.a[k], spec.b[k], t);
  const [head, sh, hip, knee, foot, elbow, hand] = (["head", "sh", "hip", "knee", "foot", "elbow", "hand"] as const).map(j);
  const seg = (p: P, q: P) => <line x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} />;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label={`Animated form guide for ${name}`} className="mx-auto">
      <g style={{ stroke: "rgba(255,255,255,0.14)" }} strokeWidth="1.5" strokeLinecap="round">
        <line x1="4" y1={spec.floor ?? 92} x2="96" y2={spec.floor ?? 92} />
        {spec.bar && <line x1="30" y1="6" x2="70" y2="6" style={{ stroke: "rgba(255,255,255,0.4)" }} strokeWidth="2.5" />}
      </g>
      <g style={{ stroke: "rgb(var(--luna))" }} strokeWidth="3.2" strokeLinecap="round" fill="none">
        {seg(sh, hip)}
        {seg(hip, knee)}
        {seg(knee, foot)}
        {seg(sh, elbow)}
        {seg(elbow, hand)}
        <circle cx={head[0]} cy={head[1]} r="6" />
      </g>
      <circle cx={hand[0]} cy={hand[1]} r="2.6" style={{ fill: "rgb(var(--luna-light))" }} />
    </svg>
  );
}
