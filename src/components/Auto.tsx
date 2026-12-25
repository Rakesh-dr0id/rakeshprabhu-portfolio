/** The small auto that drives along the bar as you scroll. Facing right. */
export function Auto() {
  const wheel = (x: number) => (
    <g className="wheel" style={{ transformOrigin: `${x}px 27px` }}>
      <circle cx={x} cy={27} r={4.6} fill="#15161a" /><circle cx={x} cy={27} r={2} fill="#dfe6ea" /><path d={`M${x - 2} 27h4M${x} 25v4`} stroke="#15161a" strokeWidth={0.9} />
    </g>
  );
  return (
    <svg viewBox="0 0 46 32" aria-hidden="true">
      <path d="M5 8q2-4 8-4h13q5 0 7 4l1 3H5z" fill="#1d1a20" />
      <path d="M5 11h3v8H5zM19 11h2v8h-2z" fill="#1d1a20" />
      <path d="M31 10l4 8" stroke="#1d1a20" strokeWidth={1.8} />
      <path d="M21 11h9l3 7H21z" fill="#a9e6f2" opacity={0.75} />
      <circle cx={16} cy={12.5} r={2.6} fill="#8a5636" /><path d="M12 20q0-5 4-5t4 5z" fill="#c2a46a" />
      <path d="M3 18h30l7 2q3 1 3 5h-5a5 5 0 0 0-10 0H15a5 5 0 0 0-10 0H3z" fill="#ffc61a" />
      <path d="M3 21.5h22" stroke="#12945f" strokeWidth={1.8} />
      <circle cx={41} cy={21.5} r={1.6} fill="#fff6d8" />
      {wheel(10)}{wheel(33)}
    </svg>
  );
}
