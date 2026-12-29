// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import type {
  ReplayEvent,
  RunResult,
  TaskDefinition,
  TaskResult,
} from '@queuescope/contracts';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { TaskTimeline } from './TaskTimeline';
import { DecisionScene } from './DecisionScene';

const fifoTasks: TaskResult[] = [
  {
    taskId: 'task-a',
    workerId: 'worker-1',
    initialPriority: 1,
    arrivalTime: 0,
    serviceStartTime: 0,
    completionTime: 3,
    waitingTime: 0,
    turnaroundTime: 3,
  },
  {
    taskId: 'task-b',
    workerId: 'worker-1',
    initialPriority: 5,
    arrivalTime: 0,
    serviceStartTime: 3,
    completionTime: 5,
    waitingTime: 3,
    turnaroundTime: 5,
  },
];

const priorityTasks: TaskResult[] = [
  {
    taskId: 'task-a',
    workerId: 'worker-1',
    initialPriority: 1,
    arrivalTime: 0,
    serviceStartTime: 2,
    completionTime: 5,
    waitingTime: 2,
    turnaroundTime: 5,
  },
  {
    taskId: 'task-b',
    workerId: 'worker-1',
    initialPriority: 5,
    arrivalTime: 0,
    serviceStartTime: 0,
    completionTime: 2,
    waitingTime: 0,
    turnaroundTime: 2,
  },
];

const tasks: TaskDefinition[] = [
  {
    id: 'task-a',
    sequence: 0,
    type: 'test',
    arrivalTime: 0,
    serviceDuration: 3,
    initialPriority: 1,
  },
  {
    id: 'task-b',
    sequence: 1,
    type: 'test',
    arrivalTime: 0,
    serviceDuration: 2,
    initialPriority: 5,
  },
];

const fifoEvents: ReplayEvent[] = [
  { sequence: 0, time: 0, kind: 'arrival', taskId: 'task-a' },
  { sequence: 1, time: 0, kind: 'arrival', taskId: 'task-b' },
  {
    sequence: 2,
    time: 0,
    kind: 'dispatch',
    taskId: 'task-a',
    workerId: 'worker-1',
    candidateTaskIds: ['task-a', 'task-b'],
    reason: { basis: 'fifo', selectionValue: 0, tieBreak: 'sequence' },
  },
  {
    sequence: 3,
    time: 3,
    kind: 'completion',
    taskId: 'task-a',
    workerId: 'worker-1',
  },
  {
    sequence: 4,
    time: 3,
    kind: 'dispatch',
    taskId: 'task-b',
    workerId: 'worker-1',
    candidateTaskIds: ['task-b'],
    reason: { basis: 'only-ready', selectionValue: null, tieBreak: null },
  },
  {
    sequence: 5,
    time: 5,
    kind: 'completion',
    taskId: 'task-b',
    workerId: 'worker-1',
  },
];

const priorityEvents: ReplayEvent[] = [
  { sequence: 0, time: 0, kind: 'arrival', taskId: 'task-a' },
  { sequence: 1, time: 0, kind: 'arrival', taskId: 'task-b' },
  {
    sequence: 2,
    time: 0,
    kind: 'dispatch',
    taskId: 'task-b',
    workerId: 'worker-1',
    candidateTaskIds: ['task-a', 'task-b'],
    reason: { basis: 'strict-priority', selectionValue: 5, tieBreak: null },
  },
  {
    sequence: 3,
    time: 2,
    kind: 'completion',
    taskId: 'task-b',
    workerId: 'worker-1',
  },
  {
    sequence: 4,
    time: 2,
    kind: 'dispatch',
    taskId: 'task-a',
    workerId: 'worker-1',
    candidateTaskIds: ['task-a'],
    reason: { basis: 'only-ready', selectionValue: null, tieBreak: null },
  },
  {
    sequence: 5,
    time: 5,
    kind: 'completion',
    taskId: 'task-a',
    workerId: 'worker-1',
  },
];

function makeRun(
  runId: string,
  policy: RunResult['policy'],
  taskResults: TaskResult[],
  events: ReplayEvent[],
): RunResult {
  const waits = taskResults
    .map((task) => task.waitingTime)
    .sort((a, b) => a - b);
  const turnarounds = taskResults
    .map((task) => task.turnaroundTime)
    .sort((a, b) => a - b);
  const summary = (values: number[]) => ({
    sampleSize: values.length,
    mean: (values[0]! + values[1]!) / 2,
    median: (values[0]! + values[1]!) / 2,
    p95: values[1]!,
    maximum: values[1]!,
  });
  return {
    runId,
    scenarioId: 'scenario-timeline',
    policy,
    engineVersion: '0.3.0',
    taskResults,
    events,
    metrics: {
      completedTaskCount: 2,
      simulationSpan: 5,
      throughput: 2 / 5,
      workerUtilization: 1,
      waitingTime: summary(waits),
      turnaroundTime: summary(turnarounds),
      byInitialPriority: taskResults.map((task) => ({
        initialPriority: task.initialPriority,
        completedTaskCount: 1,
        waitingTime: {
          sampleSize: 1,
          mean: task.waitingTime,
          median: task.waitingTime,
          p95: task.waitingTime,
          maximum: task.waitingTime,
        },
        turnaroundTime: {
          sampleSize: 1,
          mean: task.turnaroundTime,
          median: task.turnaroundTime,
          p95: task.turnaroundTime,
          maximum: task.turnaroundTime,
        },
      })),
    },
  };
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('línia temporal de tasques', () => {
  it('manté visible el worker de destí quan hi ha més estacions que espai', () => {
    const distantWorkerEvents: ReplayEvent[] = [
      { sequence: 0, time: 0, kind: 'arrival', taskId: 'task-a' },
      {
        sequence: 1,
        time: 0,
        kind: 'dispatch',
        taskId: 'task-a',
        workerId: 'worker-8',
        candidateTaskIds: ['task-a'],
        reason: { basis: 'only-ready', selectionValue: null, tieBreak: null },
      },
    ];
    render(
      <DecisionScene
        events={distantWorkerEvents}
        tasks={[tasks[0]!]}
        results={[]}
        workerIds={Array.from(
          { length: 8 },
          (_, index) => `worker-${index + 1}`,
        )}
        accent="#3170A4"
      />,
    );

    const advance = screen.getByRole('button', {
      name: 'Avança un esdeveniment',
    });
    fireEvent.click(advance);
    expect(
      within(
        screen.getByRole('region', { name: 'Workers de la simulació' }),
      ).getByText('worker-8'),
    ).toBeTruthy();
    expect(
      screen.getByText('4 workers més · consulta els estats'),
    ).toBeTruthy();
    fireEvent.click(advance);
    expect(
      within(
        screen.getByRole('region', { name: 'Workers de la simulació' }),
      ).getByText('task-a'),
    ).toBeTruthy();
  });

  it('representa dos workers ocupats i allibera només el que acaba', () => {
    const parallelEvents: ReplayEvent[] = [
      { sequence: 0, time: 0, kind: 'arrival', taskId: 'task-a' },
      { sequence: 1, time: 0, kind: 'arrival', taskId: 'task-b' },
      {
        sequence: 2,
        time: 0,
        kind: 'dispatch',
        taskId: 'task-a',
        workerId: 'worker-1',
        candidateTaskIds: ['task-a', 'task-b'],
        reason: { basis: 'fifo', selectionValue: 0, tieBreak: 'sequence' },
      },
      {
        sequence: 3,
        time: 0,
        kind: 'dispatch',
        taskId: 'task-b',
        workerId: 'worker-2',
        candidateTaskIds: ['task-b'],
        reason: { basis: 'only-ready', selectionValue: null, tieBreak: null },
      },
      {
        sequence: 4,
        time: 2,
        kind: 'completion',
        taskId: 'task-b',
        workerId: 'worker-2',
      },
    ];
    render(
      <DecisionScene
        events={parallelEvents}
        tasks={tasks}
        results={[]}
        workerIds={['worker-1', 'worker-2']}
        accent="#3170A4"
      />,
    );

    const next = screen.getByRole('button', { name: 'Avança un esdeveniment' });
    for (let index = 0; index < 4; index += 1) fireEvent.click(next);
    const workers = screen.getByRole('region', {
      name: 'Workers de la simulació',
    });
    expect(within(workers).getByText('task-a')).toBeTruthy();
    expect(within(workers).getByText('task-b')).toBeTruthy();
    fireEvent.click(next);
    expect(within(workers).getByText('task-a')).toBeTruthy();
    expect(within(workers).queryByText('task-b')).toBeNull();
    expect(within(workers).getByText('Lliure')).toBeTruthy();
  });

  it('manté visible la tasca despatxada encara que la cua sigui llarga', () => {
    const manyTasks: TaskDefinition[] = Array.from(
      { length: 8 },
      (_, index) => ({
        id: `task-${index + 1}`,
        sequence: index,
        type: 'test',
        arrivalTime: 0,
        serviceDuration: 1,
        initialPriority: index + 1,
      }),
    );
    const events: ReplayEvent[] = [
      ...manyTasks.map((task, sequence) => ({
        sequence,
        time: 0,
        kind: 'arrival' as const,
        taskId: task.id,
      })),
      {
        sequence: 8,
        time: 0,
        kind: 'dispatch',
        taskId: 'task-8',
        workerId: 'worker-1',
        candidateTaskIds: manyTasks.map((task) => task.id),
        reason: { basis: 'strict-priority', selectionValue: 8, tieBreak: null },
      },
    ];
    render(
      <DecisionScene
        events={events}
        tasks={manyTasks}
        results={[]}
        workerIds={['worker-1']}
        accent="#A95820"
      />,
    );

    const next = screen.getByRole('button', { name: 'Avança un esdeveniment' });
    for (let index = 0; index < 8; index += 1) fireEvent.click(next);
    const queue = screen.getByRole('region', { name: 'Cua de tasques' });
    expect(within(queue).getByText('task-8')).toBeTruthy();
    expect(within(queue).getByText('+2 més')).toBeTruthy();
    fireEvent.click(next);
    expect(screen.getByText(/Prioritat inicial més alta \(8\)/)).toBeTruthy();
    expect(screen.getByText('→ worker-1')).toBeTruthy();
    expect(document.querySelectorAll('[data-task-id="task-8"]')).toHaveLength(
      1,
    );
    expect(
      within(
        screen.getByRole('region', { name: 'Workers de la simulació' }),
      ).getByText('task-8'),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Reinicia la vista' }));
    expect(
      screen.getByText('ABANS DEL PRIMER ESDEVENIMENT · 9 PASSOS'),
    ).toBeTruthy();
  });
  it('avança pels esdeveniments desats i actualitza la cua i el worker', () => {
    render(
      <TaskTimeline
        runs={[makeRun('fifo-run', { id: 'fifo' }, fifoTasks, fifoEvents)]}
        workerCount={1}
        tasks={tasks}
      />,
    );

    const next = screen.getByRole('button', { name: 'Avança un esdeveniment' });
    fireEvent.click(next);
    fireEvent.click(next);
    expect(screen.getByText('TICK 0 · ESDEVENIMENT 2 DE 6')).toBeTruthy();
    expect(
      screen.getByText(
        /Cursor del replay · tick 0, esdeveniment 2 de 6\. Tasca task-b/,
      ),
    ).toBeTruthy();
    expect(
      document.querySelector('li[data-active-task="true"]')?.textContent,
    ).toContain('task-b');
    expect(
      within(screen.getByRole('region', { name: 'Cua de tasques' })).getByText(
        'task-b',
      ),
    ).toBeTruthy();
    fireEvent.click(next);
    expect(
      screen.getByText(
        /Cursor del replay · tick 0, esdeveniment 3 de 6\. Tasca task-a/,
      ),
    ).toBeTruthy();
    expect(
      document.querySelector('li[data-active-task="true"]')?.textContent,
    ).toContain('task-a');
    expect(
      within(
        screen.getByRole('region', { name: 'Workers de la simulació' }),
      ).getByText('task-a'),
    ).toBeTruthy();
    fireEvent.click(next);
    expect(screen.getByText('TICK 3 · ESDEVENIMENT 4 DE 6')).toBeTruthy();
    expect(
      within(
        screen.getByRole('region', { name: 'Workers de la simulació' }),
      ).getByText('Lliure'),
    ).toBeTruthy();
    expect(
      within(
        screen.getByRole('region', { name: 'Tasques completades' }),
      ).getByText('task-a'),
    ).toBeTruthy();
  });

  it('pot pausar la reproducció automàtica sense alterar el tick actual', () => {
    vi.useFakeTimers();
    render(
      <TaskTimeline
        runs={[makeRun('fifo-run', { id: 'fifo' }, fifoTasks, fifoEvents)]}
        workerCount={1}
        tasks={tasks}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Reprodueix' }));
    act(() => vi.advanceTimersByTime(950));
    expect(screen.getByText('TICK 0 · ESDEVENIMENT 1 DE 6')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Pausa' }));
    act(() => vi.advanceTimersByTime(1800));
    expect(screen.getByText('TICK 0 · ESDEVENIMENT 1 DE 6')).toBeTruthy();
  });

  it('manté els passos manuals quan es demana moviment reduït', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
    render(
      <TaskTimeline
        runs={[makeRun('fifo-run', { id: 'fifo' }, fifoTasks, fifoEvents)]}
        workerCount={1}
        tasks={tasks}
      />,
    );

    expect(screen.getByRole('button', { name: 'Reprodueix' })).toBeTruthy();
    expect(
      screen.getByText(/Moviment reduït: els canvis són immediats/),
    ).toBeTruthy();
    for (let index = 0; index < 3; index += 1) {
      fireEvent.click(
        screen.getByRole('button', { name: 'Avança un esdeveniment' }),
      );
    }
    expect(screen.getByText('TICK 0 · ESDEVENIMENT 3 DE 6')).toBeTruthy();
    expect(
      within(
        screen.getByRole('region', { name: 'Workers de la simulació' }),
      ).getByText('task-a'),
    ).toBeTruthy();
  });

  it('mostra els temps desats de la política seleccionada, sense recalcular-los', () => {
    render(
      <TaskTimeline
        runs={[
          makeRun('fifo-run', { id: 'fifo' }, fifoTasks, fifoEvents),
          makeRun(
            'priority-run',
            { id: 'strict-priority' },
            priorityTasks,
            priorityEvents,
          ),
        ]}
        workerCount={1}
        tasks={tasks}
      />,
    );

    expect(
      screen.getByRole('img', {
        name: /task-b: arriba al tick 0, espera 3 ticks i es processa del tick 3 al 5/,
      }),
    ).toBeTruthy();
    for (let index = 0; index < 3; index += 1) {
      fireEvent.click(
        screen.getByRole('button', { name: 'Avança un esdeveniment' }),
      );
    }
    expect(screen.getByText('TICK 0 · ESDEVENIMENT 3 DE 6')).toBeTruthy();
    expect(
      within(
        screen.getByRole('region', { name: 'Workers de la simulació' }),
      ).getByText('task-a'),
    ).toBeTruthy();
    fireEvent.keyDown(
      screen.getByRole('combobox', { name: 'Política del recorregut' }),
      { key: 'ArrowDown' },
    );
    fireEvent.click(screen.getByRole('option', { name: 'Prioritat estricta' }));
    expect(
      screen.getByRole('img', {
        name: /task-b: arriba al tick 0, espera 0 ticks i es processa del tick 0 al 2/,
      }),
    ).toBeTruthy();
    expect(
      screen.getByRole('img', {
        name: /task-a: arriba al tick 0, espera 2 ticks i es processa del tick 2 al 5/,
      }),
    ).toBeTruthy();
    expect(
      screen.getByText('ABANS DEL PRIMER ESDEVENIMENT · 6 PASSOS'),
    ).toBeTruthy();
    expect(
      screen.getByText('Cursor del replay · abans del primer esdeveniment.'),
    ).toBeTruthy();
    for (let index = 0; index < 3; index += 1) {
      fireEvent.click(
        screen.getByRole('button', { name: 'Avança un esdeveniment' }),
      );
    }
    expect(
      within(
        screen.getByRole('region', { name: 'Workers de la simulació' }),
      ).getByText('task-b'),
    ).toBeTruthy();
    expect(screen.getByText(/Prioritat inicial més alta \(5\)/)).toBeTruthy();
  });

  it('conserva la línia temporal en una execució antiga sense esdeveniments', () => {
    const oldRun = makeRun('old-run', { id: 'fifo' }, fifoTasks, fifoEvents);
    render(
      <TaskTimeline
        runs={[{ ...oldRun, events: undefined }]}
        workerCount={1}
        tasks={tasks}
      />,
    );

    expect(
      screen.getByText(/abans que el motor desés els esdeveniments/),
    ).toBeTruthy();
    expect(
      screen.getByRole('img', {
        name: /task-b: arriba al tick 0, espera 3 ticks/,
      }),
    ).toBeTruthy();
  });
});
