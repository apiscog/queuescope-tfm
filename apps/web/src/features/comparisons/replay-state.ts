import type { ReplayEvent } from '@queuescope/contracts';

export type ReplayState = {
  entered: Set<string>;
  pending: string[];
  active: Map<string, string>;
  completed: string[];
};

export function stateAfterEvents(
  events: readonly ReplayEvent[],
  index: number,
): ReplayState {
  const entered = new Set<string>();
  const pending: string[] = [];
  const active = new Map<string, string>();
  const completed: string[] = [];
  for (const event of events.slice(0, index + 1)) {
    if (event.kind === 'arrival') {
      entered.add(event.taskId);
      pending.push(event.taskId);
    } else if (event.kind === 'dispatch') {
      const position = pending.indexOf(event.taskId);
      if (position >= 0) pending.splice(position, 1);
      active.set(event.workerId, event.taskId);
    } else {
      active.delete(event.workerId);
      completed.push(event.taskId);
    }
  }
  return { entered, pending, active, completed };
}

export function visibleIds(
  ids: readonly string[],
  pinned?: string,
): { visible: string[]; hidden: number } {
  const visible = ids.slice(0, 5);
  if (pinned && ids.includes(pinned) && !visible.includes(pinned))
    visible.push(pinned);
  return { visible, hidden: ids.length - visible.length };
}
