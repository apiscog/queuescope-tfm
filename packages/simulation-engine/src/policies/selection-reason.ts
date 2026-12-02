import type { DispatchReason, TaskDefinition } from '@queuescope/contracts';

export function selectionReason(
  basis: Exclude<DispatchReason['basis'], 'only-ready'>,
  readyTasks: readonly TaskDefinition[],
  selected: TaskDefinition,
  score: (task: TaskDefinition) => number,
): DispatchReason {
  if (readyTasks.length === 1) {
    return { basis: 'only-ready', tieBreak: null, selectionValue: null };
  }

  const selectionValue = score(selected);
  const peers = readyTasks.filter((task) => score(task) === selectionValue);
  if (peers.length === 1) {
    return { basis, tieBreak: null, selectionValue };
  }

  const sameArrival = peers.filter(
    (task) => task.arrivalTime === selected.arrivalTime,
  );
  if (sameArrival.length === 1) {
    return { basis, tieBreak: 'arrival', selectionValue };
  }
  const sameSequence = sameArrival.filter(
    (task) => task.sequence === selected.sequence,
  );
  return {
    basis,
    tieBreak: sameSequence.length === 1 ? 'sequence' : 'identifier',
    selectionValue,
  };
}
