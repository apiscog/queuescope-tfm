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
import { useCallback, useEffect, useRef, useState } from 'react';

import { colors } from '../../theme';
import './decision-diorama.css';
import { IsometricReplay } from './IsometricReplay';
import { stateAfterEvents, visibleIds } from './replay-state';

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
        borderLeft: `4px solid ${accent}`,
        bgcolor: highlighted ? '#F9E8BE' : '#E8C9A1',
        boxShadow: highlighted ? `0 0 0 2px ${accent}` : undefined,
      }}
    >
      {id}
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
      {hidden > 0 && <span className="diorama-more">+{hidden} més</span>}
      {ids.length === 0 && <span className="diorama-empty">Cap tasca</span>}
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
  const [animationPaused, setAnimationPaused] = useState(false);
  const [speed, setSpeed] = useState(950);
  const [sceneVisible, setSceneVisible] = useState(true);
  const sceneRef = useRef<HTMLDivElement>(null);
  const artWindowRef = useRef<HTMLDivElement>(null);
  const current = events[index];
  const next = events[index + 1];
  const state = stateAfterEvents(events, index);
  const entering = tasks
    .filter((task) => !state.entered.has(task.id))
    .map((task) => task.id);
  const resultsById = new Map(results.map((result) => [result.taskId, result]));
  const isPlaying = playing && index < events.length - 1;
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
    if (!events[index + 1]) return;
    setAnimationPaused(false);
    setIndex(index + 1);
    onEventChange?.(index + 1);
  }, [events, index, onEventChange]);

  useEffect(() => {
    const element = sceneRef.current;
    if (!element || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(([entry]) =>
      setSceneVisible(entry?.isIntersecting ?? false),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const windowElement = artWindowRef.current;
    if (!windowElement || windowElement.clientWidth >= 600) return;
    windowElement.scrollLeft =
      (windowElement.scrollWidth - windowElement.clientWidth) / 2;
  }, []);

  useEffect(() => {
    if (!isPlaying || !sceneVisible) return;
    const timer = window.setTimeout(advance, speed);
    return () => window.clearTimeout(timer);
  }, [advance, isPlaying, sceneVisible, speed]);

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
          <Button
            variant="contained"
            onClick={() => {
              if (isPlaying) {
                setPlaying(false);
                setAnimationPaused(true);
              } else {
                setAnimationPaused(false);
                if (index === events.length - 1) {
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
              setAnimationPaused(false);
              setIndex(-1);
              onEventChange?.(-1);
            }}
            disabled={index < 0}
          >
            Reinicia la vista
          </Button>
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
        </Stack>
        {reduceMotion && (
          <Typography variant="body2" color="text.secondary">
            Moviment reduït: els canvis són immediats. Pots avançar un
            esdeveniment cada vegada.
          </Typography>
        )}
        <Box role="status" aria-live="polite" className="diorama-event">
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
          data-visible={sceneVisible}
        >
          <Box
            ref={artWindowRef}
            className="diorama-art-window"
            tabIndex={0}
            aria-label="Vista de la instal·lació. Desplaça't lateralment per veure tota la cinta"
          >
            <IsometricReplay
              events={events}
              index={index}
              taskIds={tasks.map((task) => task.id)}
              workerIds={visibleWorkerIds}
              accent={accent}
              speed={speed}
              paused={animationPaused}
              visible={sceneVisible}
              reduceMotion={reduceMotion}
            />
          </Box>
          <Typography className="diorama-scroll-hint">
            Desplaça la maqueta lateralment per veure l'entrada i la sortida.
          </Typography>
          <Box className="diorama-overview">
            <Paper
              component="section"
              variant="outlined"
              aria-label="Entrada de tasques"
              className="diorama-zone"
            >
              <Typography className="diorama-zone__title">
                Entrada · {entering.length}
              </Typography>
              <Typography variant="caption" className="diorama-zone__hint">
                Pendents d'arribar · fora de la cinta
              </Typography>
              <TokenGroup
                ids={entering}
                accent={colors.muted}
                pinned={next?.kind === 'arrival' ? next.taskId : undefined}
              />
            </Paper>
            <Paper
              component="section"
              variant="outlined"
              aria-label="Cua de tasques"
              className="diorama-zone"
            >
              <Typography className="diorama-zone__title">
                En cua · {state.pending.length}
              </Typography>
              <Typography variant="caption" className="diorama-zone__hint">
                Ordre d'arribada visible
              </Typography>
              <TokenGroup
                ids={state.pending}
                accent={accent}
                pinned={next?.kind === 'dispatch' ? next.taskId : undefined}
              />
            </Paper>
            <Box
              className={`diorama-gate${current?.kind === 'dispatch' ? ' diorama-gate--active' : ''}`}
              aria-label="Desviador de despatx"
              sx={{ '--diorama-accent': accent }}
            >
              <Typography className="diorama-gate__label">DESPATX</Typography>
              <Typography className="diorama-gate__route">
                {current?.kind === 'dispatch'
                  ? `→ ${current.workerId}`
                  : 'Ruta al worker'}
              </Typography>
            </Box>
            <Paper
              component="section"
              variant="outlined"
              aria-label="Workers de la simulació"
              className="diorama-zone diorama-zone--workers"
            >
              <Typography className="diorama-zone__title">Workers</Typography>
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
                              (result.completionTime -
                                result.serviceStartTime)) *
                              100,
                          ),
                        )
                      : 0;
                  return (
                    <Box
                      key={workerId}
                      className={`diorama-worker${taskId ? ' diorama-worker--busy' : ''}`}
                    >
                      <Stack
                        direction="row"
                        sx={{
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 1,
                        }}
                      >
                        <Typography sx={{ fontSize: 12, fontWeight: 800 }}>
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
                          <Typography variant="body2">Lliure</Typography>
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
                          <Typography variant="caption">
                            En servei · {Math.round(progress)} % del temps
                            virtual
                          </Typography>
                        </Box>
                      )}
                    </Box>
                  );
                })}
                {remainingWorkerIds.length > 0 && (
                  <Box component="details" className="diorama-more-workers">
                    <Box component="summary">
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
            <Paper
              component="section"
              variant="outlined"
              aria-label="Tasques completades"
              className="diorama-zone"
            >
              <Typography className="diorama-zone__title">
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
