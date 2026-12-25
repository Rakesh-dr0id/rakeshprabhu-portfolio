import { loopPath } from '@/play/kolam';

/** The kolam as a mark: nine dots, and a loop for each thing found. */
export function Kolam() {
  return (
    <svg className="kolam" viewBox="-3.2 -3.2 6.4 6.4" aria-hidden="true">
      {Array.from({ length: 9 }, (_, i) => <path key={i} d={loopPath(i, 3)} pathLength={1} />)}
      {Array.from({ length: 9 }, (_, i) => <circle key={i} cx={(i % 3) * 2 - 2} cy={Math.floor(i / 3) * 2 - 2} r={0.2} />)}
    </svg>
  );
}
