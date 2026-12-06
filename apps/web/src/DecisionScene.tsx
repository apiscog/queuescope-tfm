import {
  Alert,
  Box,
  Button,
  LinearProgress,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
  useMediaQuery,
} from '@mui/material';
import type {
  ReplayEvent,
  TaskDefinition,
  TaskResult,
} from '@queuescope/contracts';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

import { colors } from './theme';
import './decision-diorama.css';

type SceneState = {
  entered: Set<string>;
  pending: string[];
  active: Map<string, string>;
  completed: string[];
};

export function stateAfterEvents(
  events: readonly ReplayEvent[],
  index: number,
): SceneState {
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

function visibleIds(
  ids: readonly string[],
  pinned?: string,
): { visible: string[]; hidden: number } {
  const visible = ids.slice(0, 5);
  if (pinned && ids.includes(pinned) && !visible.includes(pinned))
    visible.push(pinned);
  return { visible, hidden: ids.length - visible.length };
}

function TaskToken({
  id,
  accent,
  highlighted = false,
}: {
  id: string;
  accent: string;
  highlighted?: boolean;
}) {
  return (
    <Box
      data-task-id={id}
      title={id}
      className={`diorama-parcel${highlighted ? ' diorama-parcel--selected' : ''}`}
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        minHeight: 38,
        px: 1.15,
        position: 'relative',
        borderRadius: 1,
        border: '1px solid #F3DEC2',
        borderLeft: `4px solid ${accent}`,
        borderBottom: '5px solid #9A7154',
        bgcolor: highlighted ? '#F9E8BE' : '#E8C9A1',
        color: colors.ink,
        fontFamily: 'ui-monospace, monospace',
        fontWeight: 750,
        fontSize: 12,
        boxShadow: highlighted
          ? `0 0 0 2px ${accent}, 0 15px 26px rgba(231,224,145,.4)`
          : '0 8px 0 rgba(79,48,30,.8), 0 16px 22px rgba(0,0,0,.32)',
        maxWidth: '100%',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
      }}
    >
      {id}
    </Box>
  );
}

function FlowArrow({
  active = false,
  gate = false,
}: {
  active?: boolean;
  gate?: boolean;
}) {
  return (
    <Box
      aria-hidden="true"
      className={`diorama-link${active ? ' diorama-link--active' : ''}${gate ? ' diorama-link--gate' : ''}`}
      sx={{
        alignSelf: 'center',
        justifySelf: 'center',
        color: active ? '#E4F6AF' : '#93BBA0',
        fontSize: 22,
        filter: active ? 'drop-shadow(0 0 9px #BDF4B8)' : 'none',
      }}
    >
      <Box component="span" sx={{ display: { xs: 'none', md: 'inline' } }}>
        {gate ? '◆' : '→'}
      </Box>
      <Box component="span" sx={{ display: { xs: 'inline', md: 'none' } }}>
        {gate ? '◆' : '↓'}
      </Box>
    </Box>
  );
}

function TokenGroup({
  ids,
  accent,
  pinned,
}: {
  ids: readonly string[];
  accent: string;
  pinned: string | undefined;
}) {
  const { visible, hidden } = visibleIds(ids, pinned);
  return (
    <Stack
      direction="row"
      sx={{ flexWrap: 'wrap', gap: 1, alignContent: 'flex-start' }}
    >
      {visible.map((id) => (
        <TaskToken
          key={id}
          id={id}
          accent={accent}
          highlighted={id === pinned}
        />
      ))}
      {hidden > 0 && (
        <Typography
          sx={{
            fontFamily: 'ui-monospace, monospace',
            fontSize: 12,
            alignSelf: 'center',
            color: '#D5E9D7',
          }}
        >
          +{hidden} més
        </Typography>
      )}
      {ids.length === 0 && (
        <Typography variant="body2" sx={{ color: '#D5E9D7' }}>
          Cap tasca
        </Typography>
      )}
    </Stack>
  );
}

function decisionText(
  event: Extract<ReplayEvent, { kind: 'dispatch' }>,
): string {
  const { reason } = event;
  if (reason.basis === 'only-ready') return 'Única tasca pendent';
  const basis =
    reason.basis === 'fifo'
      ? 'Arribada més antiga (FIFO)'
      : reason.basis === 'strict-priority'
        ? `Prioritat inicial més alta (${reason.selectionValue})`
        : `Prioritat efectiva més alta (${reason.selectionValue})`;
  const tie =
    reason.tieBreak === 'arrival'
      ? 'Desempat per arribada anterior'
      : reason.tieBreak === 'sequence'
        ? 'Desempat per ordre d’entrada'
        : reason.tieBreak === 'identifier'
          ? 'Desempat per identificador'
          : null;
  return tie ? `${basis}. ${tie}` : basis;
}

function eventText(event: ReplayEvent | undefined): string {
  if (!event) return 'Preparat per començar. Les tasques encara no han entrat.';
  if (event.kind === 'arrival') return `${event.taskId} entra a la cua.`;
  if (event.kind === 'completion')
    return `${event.taskId} acaba a ${event.workerId}.`;
  return `${event.taskId} → ${event.workerId} · ${decisionText(event)}`;
}

export function DecisionScene({
  events,
  tasks,
  results,
  workerIds,
  accent,
  onEventChange,
}: {
  events: ReplayEvent[];
  tasks: TaskDefinition[];
  results: TaskResult[];
  workerIds: string[];
  accent: string;
  onEventChange?: (index: number) => void;
}) {
  const reduceMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const [index, setIndex] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(950);
  const sceneRef = useRef<HTMLDivElement>(null);
  const flightRef = useRef<{ id: string; source: DOMRect } | null>(null);
  const animationRef = useRef<Animation | null>(null);
  const current = events[index];
  const next = events[index + 1];
  const state = stateAfterEvents(events, index);
  const entering = tasks
    .filter((task) => !state.entered.has(task.id))
    .map((task) => task.id);
  const resultsById = new Map(results.map((result) => [result.taskId, result]));
  const isPlaying = playing && index < events.length - 1 && !reduceMotion;
  const destinationWorkerId =
    current && current.kind !== 'arrival'
      ? current.workerId
      : next?.kind === 'dispatch'
        ? next.workerId
        : undefined;
  const visibleWorkerIds = workerIds.slice(0, 3);
  if (
    destinationWorkerId &&
    workerIds.includes(destinationWorkerId) &&
    !visibleWorkerIds.includes(destinationWorkerId)
  ) {
    visibleWorkerIds.push(destinationWorkerId);
  }
  const remainingWorkerIds = workerIds.filter(
    (workerId) => !visibleWorkerIds.includes(workerId),
  );

  const advance = useCallback(() => {
    const event = events[index + 1];
    if (!event) return;
    animationRef.current?.cancel();
    animationRef.current = null;
    const source = Array.from(
      sceneRef.current?.querySelectorAll<HTMLElement>('[data-task-id]') ?? [],
    ).find((element) => element.dataset.taskId === event.taskId);
    flightRef.current =
      source && !reduceMotion
        ? { id: event.taskId, source: source.getBoundingClientRect() }
        : null;
    setIndex(index + 1);
    onEventChange?.(index + 1);
  }, [events, index, onEventChange, reduceMotion]);

  useLayoutEffect(() => {
    const flight = flightRef.current;
    flightRef.current = null;
    if (!flight || reduceMotion) return;
    const target = Array.from(
      sceneRef.current?.querySelectorAll<HTMLElement>('[data-task-id]') ?? [],
    ).find((element) => element.dataset.taskId === flight.id);
    if (!target || typeof target.animate !== 'function') return;
    const destination = target.getBoundingClientRect();
    animationRef.current = target.animate(
      [
        {
          transform: `translate(${flight.source.left - destination.left}px, ${flight.source.top - destination.top}px) scale(1.05)`,
          boxShadow: '0 12px 26px rgba(24,52,38,0.22)',
        },
        {
          transform: 'translate(0, 0) scale(1)',
          boxShadow: '0 5px 12px rgba(24,52,38,0.07)',
        },
      ],
      {
        duration: Math.min(speed * 0.65, 550),
        easing: 'cubic-bezier(.22,1,.36,1)',
      },
    );
  }, [index, reduceMotion, speed]);

  useEffect(() => () => animationRef.current?.cancel(), []);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setTimeout(advance, speed);
    return () => window.clearTimeout(timer);
  }, [advance, isPlaying, speed]);

  if (events.length === 0)
    return (
      <Alert severity="info">
        Aquesta execució no conté esdeveniments per reproduir.
      </Alert>
    );

  return (
    <Paper
      component="section"
      variant="outlined"
      aria-label="Laboratori visual de la cua"
      sx={{ p: { xs: 2, sm: 3 }, bgcolor: '#E9F0E8', borderColor: '#B8D3BE' }}
    >
      <Stack spacing={2.5}>
        <Box>
          <Typography component="h3" variant="h6">
            Com decideix la política?
          </Typography>
          <Typography color="text.secondary">
            Cada pas aplica un esdeveniment real de l'execució desada. Els ticks
            són temps virtual i la velocitat només afecta la presentació.
          </Typography>
        </Box>
        <Stack
          direction="row"
          sx={{
            display: { xs: 'grid', sm: 'flex' },
            gridTemplateColumns: {
              xs: 'repeat(2, minmax(0, 1fr))',
              sm: 'none',
            },
            flexWrap: 'wrap',
            gap: 1,
            alignItems: 'center',
            '& .MuiButton-root': { minWidth: 0, height: '100%' },
          }}
        >
          {!reduceMotion && (
            <Button
              variant="contained"
              onClick={() => {
                if (isPlaying) {
                  setPlaying(false);
                  animationRef.current?.pause();
                } else {
                  animationRef.current?.play();
                  if (index === events.length - 1) {
                    animationRef.current?.cancel();
                    setIndex(-1);
                    onEventChange?.(-1);
                  }
                  setPlaying(true);
                }
              }}
            >
              {isPlaying
                ? 'Pausa'
                : index === events.length - 1
                  ? 'Reprodueix de nou'
                  : 'Reprodueix'}
            </Button>
          )}
          <Button
            variant="outlined"
            onClick={() => {
              setPlaying(false);
              advance();
            }}
            disabled={!next}
          >
            Avança un esdeveniment
          </Button>
          <Button
            variant="text"
            onClick={() => {
              setPlaying(false);
              setIndex(-1);
              onEventChange?.(-1);
              flightRef.current = null;
              animationRef.current?.cancel();
              animationRef.current = null;
            }}
            disabled={index < 0}
          >
            Reinicia la vista
          </Button>
          {!reduceMotion && (
            <TextField
              select
              size="small"
              label="Velocitat visual"
              value={speed}
              onChange={(event) => setSpeed(Number(event.target.value))}
              sx={{ width: { xs: '100%', sm: 155 }, bgcolor: '#FFFFFF' }}
            >
              <MenuItem value={1400}>Lenta</MenuItem>
              <MenuItem value={950}>Normal</MenuItem>
              <MenuItem value={650}>Ràpida</MenuItem>
            </TextField>
          )}
        </Stack>
        {reduceMotion && (
          <Typography variant="body2" color="text.secondary">
            Moviment reduït: els canvis són immediats. Pots avançar un
            esdeveniment cada vegada.
          </Typography>
        )}
        <Box
          role="status"
          aria-live="polite"
          sx={{
            p: 1.5,
            bgcolor: '#FFFFFF',
            border: `1px solid ${colors.line}`,
            borderRadius: 2,
          }}
        >
          <Typography
            sx={{
              color: colors.green,
              fontWeight: 800,
              fontFamily: 'ui-monospace, monospace',
              fontSize: 13,
            }}
          >
            {current
              ? `TICK ${current.time} · ESDEVENIMENT ${index + 1} DE ${events.length}`
              : `ABANS DEL PRIMER ESDEVENIMENT · ${events.length} PASSOS`}
          </Typography>
          <Typography sx={{ fontWeight: 650 }}>{eventText(current)}</Typography>
          {current?.kind === 'dispatch' && (
            <Typography variant="body2" color="text.secondary">
              Candidatures en el moment de decidir (
              {current.candidateTaskIds.length}):{' '}
              {current.candidateTaskIds.slice(0, 6).join(', ')}
              {current.candidateTaskIds.length > 6
                ? ` i ${current.candidateTaskIds.length - 6} més`
                : ''}
              .
            </Typography>
          )}
        </Box>
        <LinearProgress
          variant="determinate"
          value={((index + 1) / events.length) * 100}
          aria-label="Progrés de la reproducció"
          sx={{ height: 6, borderRadius: 3 }}
        />
        <Box
          ref={sceneRef}
          className="diorama-stage"
          sx={{
            p: { xs: 1.5, sm: 2.5 },
            borderRadius: 3,
            border: '1px solid #587965',
            backgroundColor: '#10251E',
            display: 'grid',
            gridTemplateColumns: {
              xs: '1fr',
              md: 'minmax(0,1fr) 28px minmax(0,1.25fr) 52px minmax(0,1.6fr) 28px minmax(0,1fr)',
            },
            gap: 1,
            alignItems: 'stretch',
          }}
        >
          <Paper
            component="section"
            variant="outlined"
            aria-label="Entrada de tasques"
            className="diorama-zone diorama-zone--entry"
            sx={{
              p: 1.5,
              minHeight: 190,
              bgcolor: 'rgba(13,42,29,.68)',
              borderColor: '#6E9375',
            }}
          >
            <Typography sx={{ fontWeight: 800, mb: 1, color: '#F4F7E9' }}>
              Entrada · {entering.length}
            </Typography>
            <TokenGroup
              ids={entering}
              accent={colors.muted}
              pinned={next?.kind === 'arrival' ? next.taskId : undefined}
            />
          </Paper>
          <FlowArrow active={current?.kind === 'arrival'} />
          <Paper
            component="section"
            variant="outlined"
            aria-label="Cua de tasques"
            className="diorama-zone diorama-zone--queue"
            sx={{
              p: 1.5,
              minHeight: 190,
              bgcolor: 'rgba(13,42,29,.68)',
              borderColor: '#A8D9A5',
            }}
          >
            <Typography sx={{ fontWeight: 800, mb: 0.3, color: '#F4F7E9' }}>
              En cua · {state.pending.length}
            </Typography>
            <Typography variant="caption" sx={{ color: '#D5E9D7' }}>
              Ordre d'arribada visible
            </Typography>
            <Box sx={{ mt: 1 }}>
              <TokenGroup
                ids={state.pending}
                accent={accent}
                pinned={next?.kind === 'dispatch' ? next.taskId : undefined}
              />
            </Box>
          </Paper>
          <FlowArrow active={current?.kind === 'dispatch'} gate />
          <Paper
            component="section"
            variant="outlined"
            aria-label="Workers de la simulació"
            className="diorama-zone diorama-zone--workers"
            sx={{
              p: 1.5,
              minHeight: 190,
              bgcolor: 'rgba(13,42,29,.68)',
              borderColor: '#6E9375',
            }}
          >
            <Typography sx={{ fontWeight: 800, mb: 1, color: '#F4F7E9' }}>
              Workers
            </Typography>
            <Stack spacing={1}>
              {visibleWorkerIds.map((workerId) => {
                const taskId = state.active.get(workerId);
                const result = taskId ? resultsById.get(taskId) : undefined;
                const progress =
                  result && current
                    ? Math.max(
                        0,
                        Math.min(
                          100,
                          ((current.time - result.serviceStartTime) /
                            (result.completionTime - result.serviceStartTime)) *
                            100,
                        ),
                      )
                    : 0;
                return (
                  <Box
                    key={workerId}
                    className={`diorama-station${taskId ? ' diorama-station--working' : ''}`}
                    sx={{
                      p: 1.5,
                      bgcolor: '#234733',
                      border: `1px solid ${taskId ? '#A8D9A5' : '#6E9375'}`,
                      borderRadius: 1.5,
                      boxShadow: taskId
                        ? '0 0 18px rgba(170,245,168,.14)'
                        : 'none',
                    }}
                  >
                    <Box className="diorama-operator" aria-hidden="true">
                      <Box className="diorama-operator__head" />
                      <Box className="diorama-operator__body" />
                      <Box className="diorama-operator__arm" />
                    </Box>
                    <Stack
                      direction="row"
                      sx={{
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 1,
                        position: 'relative',
                        zIndex: 1,
                      }}
                    >
                      <Typography
                        sx={{ fontSize: 12, fontWeight: 800, color: '#F4F7E9' }}
                      >
                        {workerId}
                      </Typography>
                      {taskId ? (
                        <TaskToken
                          id={taskId}
                          accent={accent}
                          highlighted={
                            current?.kind === 'dispatch' &&
                            current.taskId === taskId
                          }
                        />
                      ) : (
                        <Typography variant="body2" sx={{ color: '#D5E9D7' }}>
                          Lliure
                        </Typography>
                      )}
                    </Stack>
                    {taskId && result && (
                      <Box sx={{ mt: 1 }}>
                        <LinearProgress
                          variant="determinate"
                          value={progress}
                          aria-label={`Progrés de ${taskId} a ${workerId}`}
                          sx={{ height: 5, borderRadius: 3 }}
                        />
                        <Typography variant="caption" sx={{ color: '#D5E9D7' }}>
                          En servei · {Math.round(progress)} % del temps virtual
                        </Typography>
                      </Box>
                    )}
                  </Box>
                );
              })}
              {remainingWorkerIds.length > 0 && (
                <Box
                  component="details"
                  sx={{
                    color: '#D5E9D7',
                    fontSize: 12,
                    position: 'relative',
                    zIndex: 1,
                  }}
                >
                  <Box
                    component="summary"
                    sx={{ cursor: 'pointer', fontWeight: 700 }}
                  >
                    {remainingWorkerIds.length} workers més · consulta els
                    estats
                  </Box>
                  <Box component="ul" sx={{ pl: 2, my: 1 }}>
                    {remainingWorkerIds.map((workerId) => (
                      <Box component="li" key={workerId}>
                        {workerId} ·{' '}
                        {state.active.get(workerId)
                          ? `En servei: ${state.active.get(workerId)}`
                          : 'Lliure'}
                      </Box>
                    ))}
                  </Box>
                </Box>
              )}
            </Stack>
          </Paper>
          <FlowArrow active={current?.kind === 'completion'} />
          <Paper
            component="section"
            variant="outlined"
            aria-label="Tasques completades"
            className="diorama-zone diorama-zone--exit"
            sx={{
              p: 1.5,
              minHeight: 190,
              bgcolor: 'rgba(13,42,29,.68)',
              borderColor: '#6E9375',
            }}
          >
            <Typography sx={{ fontWeight: 800, mb: 1, color: '#F4F7E9' }}>
              Acabades · {state.completed.length}
            </Typography>
            <TokenGroup
              ids={state.completed}
              accent={colors.green}
              pinned={
                current?.kind === 'completion' ? current.taskId : undefined
              }
            />
          </Paper>
        </Box>
        <Typography variant="body2" color="text.secondary">
          La cua mostra fins a sis identificadors i resumeix la resta. Si la
          pròxima tasca seleccionada és més lluny, es manté visible. El progrés
          del worker només s'actualitza quan es produeix un esdeveniment
          registrat.
        </Typography>
      </Stack>
    </Paper>
  );
}
