import type { ReplayEvent } from '@queuescope/contracts';
import { describe, expect, it } from 'vitest';

import { stateAfterEvents, visibleIds } from './replay-state';

describe('estat pur del replay', () => {
  it('aplica un sol esdeveniment encara que dos comparteixin tick', () => {
    const events: ReplayEvent[] = [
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
    ];
    expect(stateAfterEvents(events, 0).pending).toEqual(['task-a']);
    expect(stateAfterEvents(events, 0).active.size).toBe(0);
    expect(stateAfterEvents(events, 1).pending).toEqual([]);
    expect(stateAfterEvents(events, 1).active.get('worker-1')).toBe('task-a');
  });

  it('manté visible la tasca seleccionada fora de les cinc primeres', () => {
    expect(visibleIds(['a', 'b', 'c', 'd', 'e', 'f', 'g'], 'g')).toEqual({
      visible: ['a', 'b', 'c', 'd', 'e', 'g'],
      hidden: 1,
    });
  });
});
