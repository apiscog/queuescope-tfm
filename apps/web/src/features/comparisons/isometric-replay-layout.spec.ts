import type { ReplayEvent } from '@queuescope/contracts';
import { describe, expect, it } from 'vitest';

import { scenePositions, transitionPoints } from './isometric-replay-layout';
import { stateAfterEvents } from './replay-state';

const arrivals: ReplayEvent[] = [
  { sequence: 0, time: 0, kind: 'arrival', taskId: 'task-a' },
  {
    sequence: 1,
    time: 0,
    kind: 'dispatch',
    taskId: 'task-a',
    workerId: 'worker-1',
    candidateTaskIds: ['task-a'],
    reason: { basis: 'only-ready', selectionValue: null, tieBreak: null },
  },
  { sequence: 2, time: 1, kind: 'arrival', taskId: 'task-b' },
  { sequence: 3, time: 1, kind: 'arrival', taskId: 'task-c' },
  {
    sequence: 4,
    time: 4,
    kind: 'completion',
    taskId: 'task-a',
    workerId: 'worker-1',
  },
];

function dispatch(
  taskId: string,
  basis: 'fifo' | 'strict-priority',
): ReplayEvent {
  return {
    sequence: 5,
    time: 4,
    kind: 'dispatch',
    taskId,
    workerId: 'worker-1',
    candidateTaskIds: ['task-b', 'task-c'],
    reason: { basis, selectionValue: basis === 'fifo' ? 1 : 5, tieBreak: null },
  };
}

describe('trajecte isomètric derivat de la traça', () => {
  it('despatxa task-b amb FIFO i task-c amb prioritat estricta al mateix worker', () => {
    const taskIds = ['task-a', 'task-b', 'task-c'];
    const workers = ['worker-1'];
    const fifo = [...arrivals, dispatch('task-b', 'fifo')];
    const priority = [...arrivals, dispatch('task-c', 'strict-priority')];
    const fifoPath = transitionPoints(fifo, 5, taskIds, workers);
    const priorityPath = transitionPoints(priority, 5, taskIds, workers);

    expect(fifoPath).not.toBeNull();
    expect(priorityPath).not.toBeNull();
    expect(fifoPath?.from).not.toEqual(priorityPath?.from);
    expect(fifoPath?.via).toEqual(priorityPath?.via);
    expect(fifoPath?.to).toEqual(priorityPath?.to);
    expect(stateAfterEvents(fifo, 5).active.get('worker-1')).toBe('task-b');
    expect(stateAfterEvents(priority, 5).active.get('worker-1')).toBe('task-c');
  });

  it('manté representada la tasca seleccionada en una cua llarga', () => {
    const taskIds = Array.from(
      { length: 9 },
      (_, index) => `task-${index + 1}`,
    );
    const events: ReplayEvent[] = taskIds.map((taskId, sequence) => ({
      sequence,
      time: 0,
      kind: 'arrival',
      taskId,
    }));
    events.push({
      sequence: 9,
      time: 0,
      kind: 'dispatch',
      taskId: 'task-9',
      workerId: 'worker-8',
      candidateTaskIds: taskIds,
      reason: { basis: 'strict-priority', selectionValue: 9, tieBreak: null },
    });
    const workers = ['worker-1', 'worker-2', 'worker-3', 'worker-8'];
    const queued = scenePositions(
      stateAfterEvents(events, 8),
      taskIds,
      workers,
      'task-9',
    );
    const dispatched = scenePositions(
      stateAfterEvents(events, 9),
      taskIds,
      workers,
    );

    expect(queued.has('task-9')).toBe(true);
    expect(transitionPoints(events, 9, taskIds, workers)?.from).toEqual(
      queued.get('task-9'),
    );
    expect(transitionPoints(events, 9, taskIds, workers)?.to).toEqual(
      dispatched.get('task-9'),
    );
    expect(dispatched.has('task-9')).toBe(true);
  });
});
