import type { ReplayEvent } from '@queuescope/contracts';

import { stateAfterEvents, visibleIds, type ReplayState } from './replay-state';

export type Point = { x: number; y: number };

type WorldPoint = { x: number; y: number; z?: number };

// La projecció i les posicions són només una representació de la traça desada.
export function project({ x, y, z = 0 }: WorldPoint): Point {
  return { x: 100 + x * 52 + y * 38, y: 370 - x * 23 + y * 21 - z * 46 };
}

export const gatePoint = project({ x: 7, y: 4, z: 0.6 });
export const exitPoint = project({ x: 12.7, y: 4.1 });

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
  allTaskIds: readonly string[],
  workerIds: readonly string[],
  pinnedQueueTask?: string,
  pinnedArrivalTask?: string,
): Map<string, Point> {
  const positions = new Map<string, Point>();
  const future = allTaskIds.filter((id) => !state.entered.has(id));
  const visibleFuture = future.slice(0, 2);
  if (
    pinnedArrivalTask &&
    future.includes(pinnedArrivalTask) &&
    !visibleFuture.includes(pinnedArrivalTask)
  ) {
    visibleFuture.push(pinnedArrivalTask);
  }
  visibleFuture.forEach((id, index) => {
    positions.set(id, project({ x: 0.2 + index * 0.62, y: 5.4, z: 0.35 }));
  });

  visibleIds(state.pending, pinnedQueueTask).visible.forEach((id, index) => {
    positions.set(id, project({ x: 2 + index * 0.76, y: 5, z: 0.35 }));
  });

  workerIds.forEach((workerId, index) => {
    const taskId = state.active.get(workerId);
    if (!taskId) return;
    const station = workerPoint(index, workerIds.length);
    positions.set(taskId, { x: station.x, y: station.y - 22 });
  });

  state.completed.slice(-3).forEach((id, index) => {
    positions.set(id, project({ x: 11.4 + index * 0.42, y: 4.1, z: 0.35 }));
  });
  return positions;
}

export function transitionPoints(
  events: readonly ReplayEvent[],
  index: number,
  allTaskIds: readonly string[],
  workerIds: readonly string[],
): { from: Point; via: Point; to: Point } | null {
  const event = events[index];
  if (!event) return null;
  const previous = stateAfterEvents(events, index - 1);
  const current = stateAfterEvents(events, index);
  const before = scenePositions(
    previous,
    allTaskIds,
    workerIds,
    event.kind === 'dispatch' ? event.taskId : undefined,
    event.kind === 'arrival' ? event.taskId : undefined,
  );
  const after = scenePositions(current, allTaskIds, workerIds);
  const from = before.get(event.taskId);
  const to = after.get(event.taskId);
  if (!from || !to) return null;
  return {
    from,
    via:
      event.kind === 'dispatch'
        ? gatePoint
        : { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 - 20 },
    to,
  };
}
