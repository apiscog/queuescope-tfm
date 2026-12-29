import type { ReplayEvent } from '@queuescope/contracts';
import { animate } from 'motion';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';

import {
  exitPoint,
  project,
  scenePositions,
  transitionPoints,
  workerPoint,
  type Point,
} from './isometric-replay-layout';
import { stateAfterEvents } from './replay-state';

type Playback = { pause: () => void; play: () => void; cancel: () => void };

function line(points: Point[]): string {
  return points.map((point) => `${point.x},${point.y}`).join(' ');
}

function Parcel({ id, selected }: { id: string; selected: boolean }) {
  return (
    <g>
      <title>{id}</title>
      <ellipse cx="2" cy="21" rx="25" ry="10" fill="#071710" opacity=".55" />
      <path
        d="M-23 -9 -3 -20 24 -9 4 2Z"
        fill={selected ? '#FFF4C7' : '#EBD8BA'}
        stroke="#FFF5DD"
        strokeWidth="1.5"
      />
      <path d="M-23 -9 4 2 4 18 -23 7Z" fill="#B88F68" stroke="#E7C9A6" />
      <path d="M4 2 24 -9 24 7 4 18Z" fill="#8E644A" stroke="#D4AE8B" />
      <path d="M-4 -14 13 -7" stroke="#B38865" strokeWidth="2" />
      <text
        y="-5"
        textAnchor="middle"
        fill="#283A2F"
        fontSize="10"
        fontFamily="ui-monospace, monospace"
        fontWeight="800"
      >
        {id.length > 10 ? `${id.slice(0, 9)}…` : id}
      </text>
    </g>
  );
}

function Station({
  point,
  id,
  active,
  selected,
}: {
  point: Point;
  id: string;
  active: boolean;
  selected: boolean;
}) {
  return (
    <g transform={`translate(${point.x} ${point.y})`}>
      <ellipse cx="5" cy="27" rx="58" ry="22" fill="#071A11" opacity=".65" />
      <path
        d="M-47 -12 -13 -37 48 -13 14 12Z"
        fill="#9DB5A0"
        stroke="#D2E0C8"
      />
      <path d="M-47 -12 14 12 14 37 -47 13Z" fill="#375B44" stroke="#8CAA8C" />
      <path d="M14 12 48 -13 48 13 14 37Z" fill="#173A2A" stroke="#76957B" />
      <path
        d="M-31 -6 3 6 3 19 -31 7Z"
        fill={active ? '#B9F1BB' : '#23372D'}
        stroke="#AED1AB"
      />
      <circle
        cx="34"
        cy="-15"
        r="6"
        fill={selected ? '#FFF2A8' : active ? '#B9F1BB' : '#688773'}
      />
      <g transform="translate(48 -40)">
        <circle cy="-11" r="8" fill="#E6C7A1" />
        <path d="M-11 -1 9 -1 14 21 -14 21Z" fill="#D9E7C0" />
        <path
          d={active ? 'M-8 7 1 11 8 4' : 'M-9 7 -14 17 M8 7 13 17'}
          fill="none"
          stroke="#E6C7A1"
          strokeWidth="5"
          strokeLinecap="round"
        />
      </g>
      <text
        x="0"
        y="64"
        textAnchor="middle"
        fill="#F1F4E9"
        fontSize="13"
        fontWeight="800"
      >
        {id}
      </text>
      <text
        x="0"
        y="80"
        textAnchor="middle"
        fill={active ? '#C3F4C8' : '#C7D9C6'}
        fontSize="11"
      >
        {active ? 'En servei' : 'Lliure'}
      </text>
    </g>
  );
}

export function IsometricReplay({
  events,
  index,
  taskIds,
  workerIds,
  accent,
  speed,
  paused,
  visible,
  reduceMotion,
}: {
  events: ReplayEvent[];
  index: number;
  taskIds: string[];
  workerIds: string[];
  accent: string;
  speed: number;
  paused: boolean;
  visible: boolean;
  reduceMotion: boolean;
}) {
  const sceneRef = useRef<SVGSVGElement>(null);
  const playbackRef = useRef<Playback | null>(null);
  const speedRef = useRef(speed);
  const visibleRef = useRef(visible);
  const pausedRef = useRef(paused);
  speedRef.current = speed;
  visibleRef.current = visible;
  pausedRef.current = paused;
  const workerKey = workerIds.join('|');
  const taskKey = taskIds.join('|');
  const stableWorkers = useMemo(() => workerIds, [workerKey]);
  const stableTasks = useMemo(() => taskIds, [taskKey]);
  const state = useMemo(() => stateAfterEvents(events, index), [events, index]);
  const current = events[index];
  const next = events[index + 1];
  const positions = useMemo(
    () =>
      scenePositions(
        state,
        stableTasks,
        stableWorkers,
        next?.kind === 'dispatch' ? next.taskId : undefined,
        next?.kind === 'arrival' ? next.taskId : undefined,
      ),
    [state, stableTasks, stableWorkers, next],
  );
  const transition = useMemo(
    () => transitionPoints(events, index, stableTasks, stableWorkers),
    [events, index, stableTasks, stableWorkers],
  );

  useLayoutEffect(() => {
    playbackRef.current?.cancel();
    playbackRef.current = null;
    if (!current || !transition || reduceMotion || !visibleRef.current) return;
    const parcel = Array.from(
      sceneRef.current?.querySelectorAll<SVGGElement>('[data-scene-task-id]') ??
        [],
    ).find((element) => element.dataset.sceneTaskId === current.taskId);
    if (!parcel) return;
    parcel.style.transform = `translate(${transition.from.x}px, ${transition.from.y}px)`;
    const duration = Math.min(speedRef.current * 0.82, 900) / 1000;
    const playback = animate(
      parcel,
      {
        x: [transition.from.x, transition.via.x, transition.to.x],
        y: [transition.from.y, transition.via.y, transition.to.y],
      },
      { duration, times: [0, 0.52, 1], ease: 'easeInOut' },
    );
    playbackRef.current = playback;
    if (pausedRef.current) playback.pause();
    return () => {
      playback.cancel();
      parcel.style.removeProperty('transform');
      parcel.style.removeProperty('transform-origin');
      parcel.style.removeProperty('transform-box');
      playbackRef.current = null;
    };
  }, [current, transition, reduceMotion, index]);

  useEffect(() => {
    if (!playbackRef.current) return;
    if (paused || !visible) playbackRef.current.pause();
    else playbackRef.current.play();
  }, [paused, visible]);

  const floor = [
    project({ x: 0, y: 0 }),
    project({ x: 14, y: 0 }),
    project({ x: 14, y: 8 }),
    project({ x: 0, y: 8 }),
  ];
  const entry = project({ x: 0.2, y: 5.4 });
  const queueStart = project({ x: 2, y: 5 });
  const queueEnd = project({ x: 5.9, y: 5 });
  const gateBase = project({ x: 7, y: 4 });
  const routeTarget =
    current?.kind === 'dispatch' ? stableWorkers.indexOf(current.workerId) : -1;

  return (
    <svg
      ref={sceneRef}
      className="diorama-installation"
      viewBox="0 0 1200 570"
      role="img"
      aria-label={`Instal·lació isomètrica de la cua. ${state.pending.length} tasques en espera, ${state.completed.length} acabades. La informació exacta apareix a sota.`}
    >
      <defs>
        <linearGradient id="iso-floor" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#466A55" />
          <stop offset=".6" stopColor="#294B3B" />
          <stop offset="1" stopColor="#173B2D" />
        </linearGradient>
        <linearGradient id="iso-belt" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#A7C0A5" />
          <stop offset=".5" stopColor="#5D8069" />
          <stop offset="1" stopColor="#254433" />
        </linearGradient>
        <pattern
          id="iso-rollers"
          width="19"
          height="19"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M1 0V19"
            stroke="#E5EACF"
            strokeOpacity=".42"
            strokeWidth="3"
          />
        </pattern>
      </defs>
      <ellipse
        cx="650"
        cy="390"
        rx="460"
        ry="160"
        fill="#071A11"
        opacity=".4"
      />
      <polygon
        points={line(floor)}
        fill="url(#iso-floor)"
        stroke="#80A586"
        strokeWidth="3"
      />
      <path
        d={`M${floor[3]!.x} ${floor[3]!.y} ${floor[2]!.x} ${floor[2]!.y}v27L${floor[3]!.x} ${floor[3]!.y + 27}Z`}
        fill="#102B20"
      />
      {Array.from({ length: 8 }, (_, index) => (
        <polyline
          key={`tile-${index}`}
          points={line([
            project({ x: index * 2, y: 0 }),
            project({ x: index * 2, y: 8 }),
          ])}
          fill="none"
          stroke="#BBD2B5"
          strokeOpacity=".1"
        />
      ))}
      <polyline
        points={line([entry, queueStart, queueEnd, gateBase])}
        fill="none"
        stroke="#10291D"
        strokeWidth="56"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <polyline
        points={line([entry, queueStart, queueEnd, gateBase])}
        fill="none"
        stroke="url(#iso-belt)"
        strokeWidth="42"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <polyline
        points={line([entry, queueStart, queueEnd, gateBase])}
        fill="none"
        stroke="url(#iso-rollers)"
        strokeWidth="36"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {stableWorkers.map((workerId, workerIndex) => {
        const station = workerPoint(workerIndex, stableWorkers.length);
        const activeRoute = routeTarget === workerIndex;
        return (
          <g key={workerId}>
            <polyline
              points={line([gateBase, station])}
              fill="none"
              stroke="#132C20"
              strokeWidth="43"
              strokeLinecap="round"
            />
            <polyline
              points={line([gateBase, station])}
              fill="none"
              stroke={activeRoute ? accent : '#6B9473'}
              strokeWidth={activeRoute ? 26 : 29}
              strokeOpacity={activeRoute ? 0.9 : 0.7}
              strokeLinecap="round"
              className={activeRoute ? 'diorama-active-route' : undefined}
            />
          </g>
        );
      })}
      <polyline
        points={line([gateBase, exitPoint])}
        fill="none"
        stroke="#63866A"
        strokeWidth="19"
        strokeLinecap="round"
        opacity=".75"
      />
      <g transform={`translate(${gateBase.x} ${gateBase.y})`}>
        <ellipse cy="32" rx="54" ry="23" fill="#06170E" opacity=".6" />
        <path
          d="M-41 -11 -4 -39 46 -20 8 10Z"
          fill="#B0C7AD"
          stroke="#E3EAD5"
        />
        <path d="M-41 -11 8 10 8 43 -41 22Z" fill="#345F45" stroke="#9AB69A" />
        <path d="M8 10 46 -20 46 12 8 43Z" fill="#193C2B" stroke="#8DAA91" />
        <path
          d="M-24 -9 1 -28 28 -18 3 1Z"
          fill={current?.kind === 'dispatch' ? accent : '#436A4F'}
          stroke="#E6EFDC"
        />
        <text
          y="70"
          textAnchor="middle"
          fill="#F4F7E9"
          fontSize="14"
          fontWeight="800"
        >
          DESPATX
        </text>
      </g>
      {stableWorkers.map((workerId, workerIndex) => (
        <Station
          key={workerId}
          point={workerPoint(workerIndex, stableWorkers.length)}
          id={workerId}
          active={state.active.has(workerId)}
          selected={
            current?.kind === 'dispatch' && current.workerId === workerId
          }
        />
      ))}
      <g transform={`translate(${exitPoint.x} ${exitPoint.y})`}>
        <ellipse cy="16" rx="55" ry="20" fill="#071A11" opacity=".55" />
        <path d="M-50 -9 2 -29 52 -7 0 14Z" fill="#8DAA92" stroke="#D2E4C9" />
        <path d="M-50 -9 0 14 0 25 -50 2Z" fill="#31563D" />
        <path d="M0 14 52 -7 52 6 0 25Z" fill="#1F3E2C" />
        <text
          y="49"
          textAnchor="middle"
          fill="#E6F2DD"
          fontSize="13"
          fontWeight="800"
        >
          SORTIDA
        </text>
      </g>
      {[...positions.entries()]
        .sort((left, right) => left[1].y - right[1].y)
        .map(([id, point]) => (
          <g
            key={`${id}-${index}`}
            data-scene-task-id={id}
            transform={`translate(${point.x} ${point.y})`}
          >
            <Parcel id={id} selected={current?.taskId === id} />
          </g>
        ))}
      <text x="230" y="482" fill="#E6F2DD" fontSize="14" fontWeight="800">
        ENTRADA
      </text>
      <text x="445" y="396" fill="#E6F2DD" fontSize="14" fontWeight="800">
        CUA · ORDRE D'ARRIBADA
      </text>
      <text x="1020" y="232" fill="#E6F2DD" fontSize="13" fontWeight="800">
        {state.completed.length} ACABADES
      </text>
    </svg>
  );
}
