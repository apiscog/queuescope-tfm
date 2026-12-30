import type { Ref } from 'react';

import { project, type Point } from './isometric-replay-layout';

function points(vertices: Point[]): string {
  return vertices.map(({ x, y }) => `${x},${y}`).join(' ');
}

export function ReplayPlatform() {
  const floor = [
    project({ x: 0, y: 0 }),
    project({ x: 14, y: 0 }),
    project({ x: 14, y: 8 }),
    project({ x: 0, y: 8 }),
  ];
  const rim = points(floor);
  const lower = floor.map(({ x, y }) => ({ x, y: y + 23 }));

  return (
    <g>
      <polygon
        points={rim}
        transform="translate(0 30)"
        fill="#060F13"
        stroke="#060F13"
        strokeWidth="13"
        strokeLinejoin="round"
        opacity=".65"
      />
      <polygon
        points={points([floor[0]!, floor[3]!, lower[3]!, lower[0]!])}
        fill="#293A3D"
      />
      <polygon
        points={points([floor[3]!, floor[2]!, lower[2]!, lower[3]!])}
        fill="#16292F"
      />
      <polygon
        points={rim}
        fill="url(#iso-floor)"
        stroke="#74858A"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {[2, 4, 6, 8, 10, 12].map((x) => (
        <polyline
          key={x}
          points={points([project({ x, y: 0 }), project({ x, y: 8 })])}
          stroke="#A8BBBA"
          strokeOpacity=".12"
        />
      ))}
      {[2, 4, 6].map((y) => (
        <polyline
          key={y}
          points={points([project({ x: 0, y }), project({ x: 14, y })])}
          stroke="#A8BBBA"
          strokeOpacity=".12"
        />
      ))}
      <polygon
        points={rim}
        fill="none"
        stroke="#52E9D1"
        strokeOpacity=".12"
        strokeWidth="6"
        strokeLinejoin="round"
      />
      <polygon
        points={rim}
        fill="none"
        stroke="#83D3C6"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <polyline
        points={points([lower[0]!, lower[3]!, lower[2]!])}
        fill="none"
        stroke="#51B4AA"
        strokeOpacity=".3"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      {floor.map(({ x, y }) => (
        <ellipse key={x} cx={x} cy={y + 3} rx="3" ry="2" fill="#A4C1BD" />
      ))}
    </g>
  );
}

export function ReplayRamp({
  from,
  to,
  raised = false,
}: {
  from: Point;
  to: Point;
  raised?: boolean;
}) {
  const width = { x: 19, y: 10.5 };
  const edge = (point: Point, side: number): Point => ({
    x: point.x + width.x * side,
    y: point.y + width.y * side,
  });
  const near = edge(from, 1);
  const far = edge(to, 1);

  return (
    <g strokeLinejoin="round">
      <polygon
        points={points([
          near,
          far,
          { ...far, y: far.y + (raised ? 26 : 8) },
          { ...near, y: near.y + (raised ? 3 : 8) },
        ])}
        fill="#0C2025"
      />
      <polygon
        points={points([edge(from, -1), edge(to, -1), far, near])}
        fill={raised ? '#172E27' : '#314B51'}
        stroke={raised ? 'none' : '#74858A'}
        strokeWidth="2"
      />
      {raised && (
        <polyline
          points={points([edge(to, -1), edge(from, -1), near, far])}
          fill="none"
          stroke="#527166"
          strokeWidth="3"
        />
      )}
      {[0.16, 0.32, 0.48, 0.64, 0.8].map((progress) => {
        const center = {
          x: from.x + (to.x - from.x) * progress,
          y: from.y + (to.y - from.y) * progress,
        };
        return (
          <polyline
            key={progress}
            points={points([edge(center, -0.78), edge(center, 0.78)])}
            stroke={raised ? '#849D8F' : '#A7BFBB'}
            strokeWidth={raised ? 5 : 2}
            opacity={raised ? '.85' : '.55'}
          />
        );
      })}
    </g>
  );
}

export function ReplayCable({ vertices }: { vertices: Point[] }) {
  const route = points(vertices);
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <polyline points={route} stroke="#101D22" strokeWidth="7" />
      <polyline points={route} stroke="#9D846C" strokeWidth="3" />
      {[vertices[0]!, vertices[vertices.length - 1]!].map(({ x, y }) => (
        <circle
          key={x}
          cx={x}
          cy={y}
          r="3.5"
          fill="#52706D"
          stroke="#A7C6C1"
          strokeWidth="1.5"
        />
      ))}
    </g>
  );
}

export function ReplayEntryArch({
  point,
  lightRef,
}: {
  point: Point;
  lightRef: Ref<SVGGElement>;
}) {
  const left = { x: -34, y: -18.8 };
  const right = { x: -left.x, y: -left.y };
  const height = 68;
  const frame = `M${left.x} ${left.y} v-${height} L${right.x} ${right.y - height} v${height}`;
  const lamp = `M${left.x} ${left.y - 36} V${left.y - height} L${right.x} ${right.y - height} V${right.y - 36}`;
  return (
    <g
      transform={`translate(${point.x} ${point.y})`}
      fill="none"
      strokeLinejoin="round"
    >
      {[left, right].map(({ x, y }) => (
        <path
          key={x}
          transform={`translate(${x} ${y})`}
          d="M-11 0 2 -6 11 0 -2 6Z"
          fill="#526C6E"
          stroke="#8BA1A0"
        />
      ))}
      <path d={frame} stroke="#12282F" strokeWidth="15" />
      <path d={frame} stroke="#779897" strokeWidth="10" />
      <path d={lamp} stroke="#8BBEB3" strokeWidth="2" />
      <g ref={lightRef} opacity="0">
        <ellipse rx="39" ry="15" fill="#59FFD4" opacity=".26" />
        <path d={lamp} stroke="#59FFD4" strokeWidth="25" opacity=".24" />
        <path d={lamp} stroke="#68FFDD" strokeWidth="12" opacity=".68" />
        <path d={lamp} stroke="#ECFFF8" strokeWidth="4" />
        <circle cx={right.x} cy={right.y - 36} r="5" fill="#ECFFF8" />
      </g>
    </g>
  );
}
