import type { ReplayEvent } from '@queuescope/contracts';

import { stateAfterEvents, type ReplayState } from './replay-state';

export type Point = { x: number; y: number };

type WorldPoint = { x: number; y: number; z?: number };

// La projecció i les posicions són només una representació de la traça desada.
export function project({ x, y, z = 0 }: WorldPoint): Point {
  return { x: 100 + x * 52 + y * 38, y: 370 - x * 23 + y * 21 - z * 46 };
}

export const gatePoint = project({ x: 7, y: 4, z: 0.6 });
export const entryLaneY = 5;
export const entryPoint = project({ x: 0.2, y: entryLaneY });
export const entryRampFoot = project({ x: -1.4, y: entryLaneY, z: -0.29 });
export const entryParcelPoint = project({ x: 0.2, y: entryLaneY, z: 0.35 });
export const exitRampStart = project({ x: 11.4, y: 4.1, z: 0.35 });
export const exitPoint = project({ x: 13.1, y: 4.1 });

export function workerPoint(index: number, count: number): Point {
  // Els tres primers llocs no es mouen quan s'afegeix un destí llunyà.
  const slots =
    count <= 2
      ? [
          { x: 10, y: 1.7 },
          { x: 10, y: 6.1 },
        ]
      : [
          { x: 9.1, y: 1.4 },
          { x: 11.2, y: 1.8 },
          { x: 9.1, y: 6.2 },
          { x: 11.2, y: 6.2 },
        ];
  return project(slots[index] ?? slots[0]!);
}

export function scenePositions(
  state: ReplayState,
  workerIds: readonly string[],
  current?: ReplayEvent,
  next?: ReplayEvent,
): Map<string, Point> {
  const positions = new Map<string, Point>();
  const arriving = current?.kind === 'arrival' ? current.taskId : undefined;
  const dispatching = next?.kind === 'dispatch' ? next.taskId : undefined;
  const visibleQueue = state.pending.slice(0, 5);
  for (const id of [arriving, dispatching]) {
    if (id === undefined || visibleQueue.includes(id)) continue;
    if (visibleQueue.length === 6) visibleQueue.splice(4, 1);
    visibleQueue.push(id);
  }
  const visibleSet = new Set(visibleQueue);
  state.pending
    .filter((id) => visibleSet.has(id))
    .forEach((id, index) => {
      positions.set(id, project({ x: 2 + index * 0.76, y: 5, z: 0.35 }));
    });

  workerIds.forEach((workerId, index) => {
    const taskId = state.active.get(workerId);
    if (!taskId) return;
    const station = workerPoint(index, workerIds.length);
    positions.set(taskId, { x: station.x, y: station.y - 22 });
  });

  state.completed.slice(-3).forEach((id, index) => {
    positions.set(id, project({ x: 12.65 + index * 0.48, y: 4.1, z: 0.35 }));
  });
  return positions;
}

export function transitionPoints(
  events: readonly ReplayEvent[],
  index: number,
  workerIds: readonly string[],
): { from: Point; via: Point; to: Point } | null {
  const event = events[index];
  if (!event) return null;
  const previous = stateAfterEvents(events, index - 1);
  const current = stateAfterEvents(events, index);
  const after = scenePositions(current, workerIds, event, events[index + 1]);
  const to = after.get(event.taskId);
  if (!to) return null;
  if (event.kind === 'arrival') {
    const landing = { ...entryRampFoot, y: entryRampFoot.y - 16 };
    return { from: { ...landing, y: landing.y - 55 }, via: landing, to };
  }
  const before = scenePositions(previous, workerIds, events[index - 1], event);
  const from = before.get(event.taskId);
  if (!from || !to) return null;
  return {
    from,
    via:
      event.kind === 'dispatch'
        ? gatePoint
        : event.kind === 'completion'
          ? exitRampStart
          : { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 - 20 },
    to,
  };
}
