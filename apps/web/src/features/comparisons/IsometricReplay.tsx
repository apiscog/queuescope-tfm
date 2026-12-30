import type { ReplayEvent } from '@queuescope/contracts';
import { animate } from 'motion';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';

import {
  entryParcelPoint,
  entryLaneY,
  entryPoint,
  entryRampFoot,
  exitPoint,
  exitRampStart,
  project,
  scenePositions,
  transitionPoints,
  workerPoint,
  type Point,
} from './isometric-replay-layout';
import { stateAfterEvents } from './replay-state';
import {
  ReplayCable,
  ReplayEntryArch,
  ReplayPlatform,
  ReplayRamp,
} from './ReplayScenery';

type Playback = { pause: () => void; play: () => void; cancel: () => void };

const beltPitch = 18;

function line(points: Point[]): string {
  return points.map((point) => `${point.x},${point.y}`).join(' ');
}

function interpolatePoint(from: Point, to: Point, progress: number): Point {
  return {
    x: from.x + (to.x - from.x) * progress,
    y: from.y + (to.y - from.y) * progress,
  };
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
        x="36"
        y="56"
        textAnchor="middle"
        fill="#F1F4E9"
        fontSize="13"
        fontWeight="800"
      >
        {id}
      </text>
      <text
        x="36"
        y="71"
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
  workerIds,
  accent,
  speed,
  paused,
  visible,
  reduceMotion,
}: {
  events: ReplayEvent[];
  index: number;
  workerIds: string[];
  accent: string;
  speed: number;
  paused: boolean;
  visible: boolean;
  reduceMotion: boolean;
}) {
  const sceneRef = useRef<SVGSVGElement>(null);
  const slatsRef = useRef<SVGGElement>(null);
  const entryLightRef = useRef<SVGGElement>(null);
  const beltOffsetRef = useRef(0);
  const playbackRef = useRef<Playback | null>(null);
  const speedRef = useRef(speed);
  const visibleRef = useRef(visible);
  const pausedRef = useRef(paused);
  speedRef.current = speed;
  visibleRef.current = visible;
  pausedRef.current = paused;
  const workerKey = workerIds.join('|');
  const stableWorkers = useMemo(() => workerIds, [workerKey]);
  const state = useMemo(() => stateAfterEvents(events, index), [events, index]);
  const current = events[index];
  const next = events[index + 1];
  const positions = useMemo(
    () => scenePositions(state, stableWorkers, current, next),
    [state, stableWorkers, current, next],
  );
  const transition = useMemo(
    () => transitionPoints(events, index, stableWorkers),
    [events, index, stableWorkers],
  );

  useLayoutEffect(() => {
    playbackRef.current?.cancel();
    playbackRef.current = null;
    const slats = slatsRef.current;
    if (index < 0) {
      beltOffsetRef.current = 0;
      slats?.setAttribute('stroke-dashoffset', '0');
    }
    if (!current || !transition || reduceMotion || !visibleRef.current) return;
    const parcel = Array.from(
      sceneRef.current?.querySelectorAll<SVGGElement>('[data-scene-task-id]') ??
        [],
    ).find((element) => element.dataset.sceneTaskId === current.taskId);
    if (!parcel) return;
    const { from, via, to } = transition;
    const arriving = current.kind === 'arrival';
    const entryLight = entryLightRef.current;
    const landingProgress = 0.3;
    const crossingProgress = 0.62;
    const initialOffset = beltOffsetRef.current;
    const beltEnd = current.kind === 'dispatch' ? via : to;
    const beltStart = arriving ? entryParcelPoint : from;
    const beltDistance =
      current.kind === 'completion'
        ? 0
        : Math.hypot(beltEnd.x - beltStart.x, beltEnd.y - beltStart.y);
    const moveBelt = (progress: number) => {
      if (beltDistance === 0) return;
      beltOffsetRef.current =
        (initialOffset - beltDistance * progress) % beltPitch;
      slats?.setAttribute('stroke-dashoffset', String(beltOffsetRef.current));
    };
    const move = (progress: number) => {
      let position: Point;
      if (arriving) {
        const rampProgress =
          (progress - landingProgress) / (crossingProgress - landingProgress);
        const beltProgress = Math.max(
          0,
          (progress - crossingProgress) / (1 - crossingProgress),
        );
        if (progress < landingProgress) {
          position = interpolatePoint(from, via, progress / landingProgress);
        } else if (progress < crossingProgress) {
          position = interpolatePoint(via, entryParcelPoint, rampProgress);
        } else {
          position = interpolatePoint(entryParcelPoint, to, beltProgress);
        }
        parcel.style.opacity = String(Math.min(1, progress / landingProgress));
        const sinceCrossing = progress - crossingProgress;
        const flash = Math.max(
          0,
          Math.min(1, 1 + sinceCrossing / 0.12, (0.28 - sinceCrossing) / 0.2),
        );
        entryLight?.setAttribute('opacity', String(flash));
        moveBelt(beltProgress);
      } else {
        position =
          progress <= 0.5
            ? interpolatePoint(from, via, progress * 2)
            : interpolatePoint(via, to, (progress - 0.5) * 2);
        moveBelt(Math.min(progress * 2, 1));
      }
      parcel.style.transform = `translate(${position.x}px, ${position.y}px)`;
    };
    move(0);
    const duration = Math.min(speedRef.current * 0.82, 900) / 1000;
    const playback = animate(
      0,
      arriving ? [0, landingProgress, crossingProgress, 1] : [0, 0.5, 1],
      {
        duration,
        times: arriving ? [0, 0.29, 0.64, 1] : [0, 0.52, 1],
        ease: arriving ? ['easeOut', 'linear', 'easeOut'] : 'easeInOut',
        onUpdate: move,
      },
    );
    playbackRef.current = playback;
    if (pausedRef.current) playback.pause();
    return () => {
      playback.cancel();
      parcel.style.removeProperty('transform');
      parcel.style.removeProperty('opacity');
      entryLight?.setAttribute('opacity', '0');
      playbackRef.current = null;
    };
  }, [current, transition, reduceMotion, index]);

  useEffect(() => {
    if (!playbackRef.current) return;
    if (paused || !visible) playbackRef.current.pause();
    else playbackRef.current.play();
  }, [paused, visible]);

  const gateBase = project({ x: 7, y: 4 });
  // El perfil transversal de la cinta comparteix els extrems de la rampa.
  const beltUnit = Math.hypot(52, 23);
  const belt = line([
    { x: 0, y: 0 },
    { x: (5.9 - 0.2) * beltUnit, y: 0 },
    { x: (7 - 0.2) * beltUnit, y: (4 - entryLaneY) * 52 },
  ]);
  const beltTransform = `matrix(${52 / beltUnit} ${-23 / beltUnit} ${38 / 52} ${21 / 52} ${entryPoint.x} ${entryPoint.y})`;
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
          <stop stopColor="#48595E" />
          <stop offset=".58" stopColor="#34464C" />
          <stop offset="1" stopColor="#283A40" />
        </linearGradient>
        <linearGradient id="iso-belt" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#A2B6A9" />
          <stop offset=".48" stopColor="#6D887A" />
          <stop offset="1" stopColor="#526C60" />
        </linearGradient>
      </defs>
      <ellipse
        cx="650"
        cy="390"
        rx="460"
        ry="160"
        fill="#071A11"
        opacity=".4"
      />
      <ReplayPlatform />
      <ReplayRamp from={entryRampFoot} to={entryPoint} raised />
      <ReplayCable
        vertices={[
          project({ x: 0.45, y: 6.05 }),
          project({ x: 0.95, y: 6.3 }),
          project({ x: 5.95, y: 6.3 }),
          project({ x: 6.55, y: 5.7 }),
          project({ x: 6.55, y: 4.8 }),
          gateBase,
        ]}
      />
      <g transform={beltTransform}>
        <polyline
          points={belt}
          fill="none"
          stroke="#091C15"
          strokeWidth="56"
          strokeLinejoin="round"
          transform="translate(2 5)"
        />
        <polyline
          points={belt}
          fill="none"
          stroke="#527166"
          strokeWidth="52"
          strokeLinejoin="round"
        />
        <polyline
          points={belt}
          fill="none"
          stroke="#172E27"
          strokeWidth="44"
          strokeLinejoin="round"
        />
        <g ref={slatsRef} fill="none" strokeLinejoin="round">
          <polyline
            points={belt}
            stroke="#39544B"
            strokeWidth="40"
            strokeDasharray={`14 ${beltPitch - 14}`}
          />
          <polyline
            points={belt}
            stroke="url(#iso-belt)"
            strokeWidth="36"
            strokeDasharray={`12 ${beltPitch - 12}`}
          />
          <polyline
            points={belt}
            stroke="#344E44"
            strokeWidth="18"
            strokeOpacity=".48"
            strokeDasharray={`8 ${beltPitch - 8}`}
          />
          <polyline
            points={belt}
            stroke="#BDCCC0"
            strokeWidth="36"
            strokeOpacity=".7"
            strokeDasharray={`2 ${beltPitch - 2}`}
          />
        </g>
      </g>
      {stableWorkers.map((workerId, workerIndex) => {
        const station = workerPoint(workerIndex, stableWorkers.length);
        const activeRoute = routeTarget === workerIndex;
        return (
          <g key={workerId}>
            <polyline
              points={line([station, exitRampStart])}
              fill="none"
              stroke="#86AAA2"
              strokeWidth="12"
              strokeLinecap="round"
              opacity=".35"
            />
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
      <ReplayRamp from={exitRampStart} to={exitPoint} />
      <g transform={`translate(${gateBase.x} ${gateBase.y})`}>
        <ellipse cy="29" rx="46" ry="18" fill="#101D22" opacity=".55" />
        <path
          d="M-41 -11 -4 -39 46 -20 8 10Z"
          fill="#9AACA9"
          stroke="#C1CDCA"
        />
        <path d="M-41 -11 8 10 8 43 -41 22Z" fill="#516365" stroke="#8C9C9C" />
        <path d="M8 10 46 -20 46 12 8 43Z" fill="#30474A" stroke="#74858A" />
        <path d="M-33 1 0 15 0 39 -33 25Z" fill="#12242A" />
        <path d="M-30 4 -3 16" stroke="#809795" strokeWidth="2" />
        <path
          d="M-24 -9 1 -28 28 -18 3 1Z"
          fill={current?.kind === 'dispatch' ? accent : '#436A4F'}
          stroke="#CBDAD5"
        />
        <text x="54" y="34" className="diorama-scene-label">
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
        <text y="49" textAnchor="middle" className="diorama-scene-label">
          SORTIDA
        </text>
        <text y="66" textAnchor="middle" className="diorama-scene-caption">
          {state.completed.length} acabades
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
      <ReplayEntryArch point={entryPoint} lightRef={entryLightRef} />
      <text x="171" y="537" textAnchor="middle" className="diorama-scene-label">
        ENTRADA
      </text>
      <text x="451" y="349" textAnchor="middle" className="diorama-scene-label">
        CUA
      </text>
      <text
        x="451"
        y="365"
        textAnchor="middle"
        className="diorama-scene-caption"
      >
        Ordre d'arribada
      </text>
    </svg>
  );
}
