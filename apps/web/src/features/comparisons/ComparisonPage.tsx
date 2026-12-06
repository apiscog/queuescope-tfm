import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Link,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import type { RunResult } from '@queuescope/contracts';
import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { Link as RouterLink, useLocation, useParams } from 'react-router';

import { getComparison } from './api';
import { DelayedApiHint } from '../../DelayedApiHint';
import { policyColors, policyName } from './comparison-presentation';
import { PriorityWaitingChart } from './PriorityWaitingChart';
import { RevealSection } from './RevealSection';
import { TaskTimeline } from './TaskTimeline';
import { colors } from '../../theme';
import { WaitingTimeChart } from './WaitingTimeChart';

const numberFormat = new Intl.NumberFormat('ca-ES', {
  maximumFractionDigits: 2,
});

function formatValue(value: number | null): string {
  return value === null ? 'No definit' : numberFormat.format(value);
}

function p95Insight(runs: RunResult[]): string | null {
  const values = runs
    .flatMap((run) => {
      const value = run.metrics.waitingTime.p95;
      return value === null ? [] : [{ name: policyName(run.policy), value }];
    })
    .sort((left, right) => left.value - right.value);

  if (values.length < 2) return null;
  const first = values[0];
  const last = values[values.length - 1];
  if (!first || !last) return null;
  if (first.value === last.value) {
    return `En aquest escenari, totes les polítiques tenen el mateix P95 d'espera: ${formatValue(first.value)} ticks.`;
  }
  const lowestNames = values
    .filter((item) => item.value === first.value)
    .map((item) => item.name)
    .join(' i ');
  const highestNames = values
    .filter((item) => item.value === last.value)
    .map((item) => item.name)
    .join(' i ');
  return `En aquest escenari, el P95 d'espera va de ${formatValue(first.value)} ticks (${lowestNames}) a ${formatValue(last.value)} ticks (${highestNames}).`;
}

function waitingExample(runs: RunResult[]): string | null {
  const run = runs[0];
  if (!run) return null;
  const task = run.taskResults.find((result) => result.waitingTime > 0);
  if (!task) {
    return `Amb ${policyName(run.policy)}, totes les tasques han començat en el mateix tick en què han arribat: espera de 0 ticks.`;
  }
  return `Amb ${policyName(run.policy)}, ${task.taskId} arriba al tick ${task.arrivalTime} i comença al tick ${task.serviceStartTime}. Ha esperat ${task.waitingTime} ticks (${task.serviceStartTime} − ${task.arrivalTime}).`;
}

function PolicyLabel({ run }: { run: RunResult }) {
  return (
    <Stack
      direction="row"
      spacing={1}
      sx={{ alignItems: 'center', minWidth: 155 }}
    >
      <Box
        sx={{
          width: 10,
          height: 10,
          borderRadius: '50%',
          bgcolor: policyColors[run.policy.id],
          flexShrink: 0,
        }}
        aria-hidden="true"
      />
      <span>{policyName(run.policy)}</span>
    </Stack>
  );
}

export function ComparisonPage() {
  const { id } = useParams<{ id: string }>();
  const { hash } = useLocation();
  const comparison = useQuery({
    queryKey: ['comparisons', id],
    queryFn: () => getComparison(id ?? ''),
    enabled: Boolean(id),
  });
  const insight = comparison.data ? p95Insight(comparison.data.runs) : null;

  useEffect(() => {
    if (!comparison.data || !hash) return;
    const target = document.getElementById(hash.slice(1));
    target?.scrollIntoView?.({ behavior: 'instant', block: 'start' });
  }, [comparison.data, hash]);

  return (
    <Stack spacing={4}>
      <Link component={RouterLink} to="/" underline="hover">
        ← Tornar als escenaris
      </Link>
      {comparison.isPending && (
        <Stack spacing={1} role="status">
          <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
            <CircularProgress size={24} />
            <Typography>Carregant la comparació…</Typography>
          </Stack>
          <DelayedApiHint />
        </Stack>
      )}
      {comparison.isError && (
        <Alert
          severity="error"
          action={
            <Button color="inherit" onClick={() => void comparison.refetch()}>
              Torna-ho a provar
            </Button>
          }
        >
          {comparison.error.message}
        </Alert>
      )}
      {comparison.data && (
        <>
          <Paper
            variant="outlined"
            sx={{
              p: { xs: 2.5, sm: 3.5 },
              bgcolor: '#123628',
              color: '#F7F8EF',
              borderColor: '#315D43',
              backgroundImage:
                'radial-gradient(circle at 85% 20%, #315D43, #123628 65%)',
              borderRadius: 4,
              overflow: 'hidden',
            }}
          >
            <Stack spacing={2}>
              <Typography
                variant="overline"
                sx={{
                  color: '#B9EFC2',
                  fontWeight: 800,
                  letterSpacing: '0.15em',
                }}
              >
                04 / RESULTATS
              </Typography>
              <Typography component="h1" variant="h4" sx={{ color: '#FFFFFF' }}>
                Comparació de {comparison.data.scenarioSnapshot.name}
              </Typography>
              {insight && (
                <Typography
                  sx={{ maxWidth: 760, color: '#E3F0E4', fontWeight: 600 }}
                >
                  {insight}
                </Typography>
              )}
              <Stack
                direction="row"
                spacing={1}
                sx={{ flexWrap: 'wrap' }}
                useFlexGap
              >
                <Chip
                  label={`${comparison.data.scenarioSnapshot.tasks.length} ${comparison.data.scenarioSnapshot.tasks.length === 1 ? 'tasca' : 'tasques'}`}
                  sx={{ bgcolor: '#E9F0E8', fontWeight: 700 }}
                />
                <Chip
                  label={`${comparison.data.scenarioSnapshot.workers.count} ${comparison.data.scenarioSnapshot.workers.count === 1 ? 'worker' : 'workers'}`}
                  sx={{ bgcolor: '#E9F0E8', fontWeight: 700 }}
                />
                <Chip
                  label={`${comparison.data.runs.length} ${comparison.data.runs.length === 1 ? 'política' : 'polítiques'}`}
                  sx={{ bgcolor: '#E9F0E8', fontWeight: 700 }}
                />
              </Stack>
              <Stack
                component="nav"
                aria-label="Seccions dels resultats"
                direction="row"
                spacing={1}
                useFlexGap
                sx={{ flexWrap: 'wrap' }}
              >
                <Button
                  component="a"
                  href="#resum"
                  size="small"
                  variant="contained"
                >
                  Resum
                </Button>
                <Button
                  component="a"
                  href="#analisi"
                  size="small"
                  variant="outlined"
                  sx={{ color: '#F7F8EF', borderColor: '#A8D9A5' }}
                >
                  Anàlisi
                </Button>
                <Button
                  component="a"
                  href="#recorregut"
                  size="small"
                  variant="outlined"
                  sx={{ color: '#F7F8EF', borderColor: '#A8D9A5' }}
                >
                  Recorregut ↓
                </Button>
                <Button
                  component={RouterLink}
                  to={`/scenarios/${encodeURIComponent(comparison.data.scenarioSnapshot.id)}`}
                  size="small"
                  variant="text"
                  sx={{ color: '#D9EFDB' }}
                >
                  Veure l'escenari utilitzat
                </Button>
              </Stack>
            </Stack>
          </Paper>
          <Alert severity="info">
            Els valors provenen d'una simulació en ticks de temps virtual i no
            mesuren el rendiment real del servidor.
          </Alert>
          <RevealSection id="resum">
            <Stack spacing={2.5}>
              <Box>
                <Typography
                  variant="overline"
                  sx={{
                    color: colors.green,
                    fontWeight: 800,
                    letterSpacing: '0.15em',
                  }}
                >
                  LECTURA PRINCIPAL
                </Typography>
                <Typography component="h2" variant="h5">
                  Resum de resultats
                </Typography>
                <Typography color="text.secondary">
                  La mateixa càrrega, mesurada amb cada política. Desplaça la
                  taula horitzontalment si cal.
                </Typography>
              </Box>
              <TableContainer
                component={Paper}
                variant="outlined"
                sx={{ overflowX: 'auto' }}
              >
                <Table
                  size="small"
                  aria-label="Comparació de mètriques"
                  sx={{ minWidth: 850 }}
                >
                  <TableHead>
                    <TableRow>
                      <TableCell>Política</TableCell>
                      <TableCell align="right">Tasques acabades</TableCell>
                      <TableCell align="right">
                        Espera mitjana (ticks)
                      </TableCell>
                      <TableCell align="right">Mediana (ticks)</TableCell>
                      <TableCell align="right">P95 (ticks)</TableCell>
                      <TableCell align="right">Espera màxima (ticks)</TableCell>
                      <TableCell align="right">Tasques per tick</TableCell>
                      <TableCell align="right">Utilització (%)</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {comparison.data.runs.map((run) => (
                      <TableRow key={run.runId}>
                        <TableCell component="th" scope="row">
                          <PolicyLabel run={run} />
                        </TableCell>
                        <TableCell align="right">
                          {run.metrics.completedTaskCount}
                        </TableCell>
                        <TableCell align="right">
                          {formatValue(run.metrics.waitingTime.mean)}
                        </TableCell>
                        <TableCell align="right">
                          {formatValue(run.metrics.waitingTime.median)}
                        </TableCell>
                        <TableCell align="right">
                          {formatValue(run.metrics.waitingTime.p95)}
                        </TableCell>
                        <TableCell align="right">
                          {formatValue(run.metrics.waitingTime.maximum)}
                        </TableCell>
                        <TableCell align="right">
                          {formatValue(run.metrics.throughput)}
                        </TableCell>
                        <TableCell align="right">
                          {formatValue(
                            run.metrics.workerUtilization === null
                              ? null
                              : run.metrics.workerUtilization * 100,
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
              <Paper variant="outlined" sx={{ p: { xs: 2.5, sm: 3 } }}>
                <Stack spacing={1.5}>
                  <Typography component="h3" variant="h6">
                    Com es llegeix aquesta taula?
                  </Typography>
                  <Typography>
                    {waitingExample(comparison.data.runs)}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    La mitjana resumeix totes les esperes. La mediana és el
                    valor central. El P95 deixa almenys el 95 % de les esperes
                    iguals o per sota, i amb molt poques tasques pot coincidir
                    amb el màxim. «Tasques per tick» indica quantes acaben per
                    unitat de temps virtual. «Utilització» és el percentatge de
                    temps disponible que els workers estan ocupats.
                  </Typography>
                  <Link
                    component={RouterLink}
                    to="/ajuda#espera"
                    underline="hover"
                    sx={{ alignSelf: 'flex-start' }}
                  >
                    Consulta el glossari de mètriques →
                  </Link>
                </Stack>
              </Paper>
            </Stack>
          </RevealSection>
          <RevealSection id="analisi">
            <Stack spacing={3}>
              <Box>
                <Typography
                  variant="overline"
                  sx={{
                    color: colors.green,
                    fontWeight: 800,
                    letterSpacing: '0.15em',
                  }}
                >
                  02 / LECTURA DELS RESULTATS
                </Typography>
                <Typography component="h2" variant="h5">
                  Anàlisi
                </Typography>
                <Typography color="text.secondary">
                  Els gràfics ajuden a veure patrons. Les taules conserven els
                  valors exactes de cada política.
                </Typography>
              </Box>
              <WaitingTimeChart runs={comparison.data.runs} />
              <Box>
                <Typography
                  variant="overline"
                  sx={{
                    color: colors.green,
                    fontWeight: 800,
                    letterSpacing: '0.15em',
                  }}
                >
                  LECTURA PER GRUPS
                </Typography>
                <Typography component="h3" variant="h5">
                  Resultats per prioritat inicial
                </Typography>
                <Typography color="text.secondary">
                  Com varia l'espera de les tasques segons la prioritat que
                  tenien en arribar?
                </Typography>
              </Box>
              <TableContainer
                component={Paper}
                variant="outlined"
                sx={{ overflowX: 'auto' }}
              >
                <Table
                  size="small"
                  aria-label="Mètriques per prioritat inicial"
                  sx={{ minWidth: 640 }}
                >
                  <TableHead>
                    <TableRow>
                      <TableCell>Política</TableCell>
                      <TableCell align="right">Prioritat</TableCell>
                      <TableCell align="right">Tasques</TableCell>
                      <TableCell align="right">
                        Espera mitjana (ticks)
                      </TableCell>
                      <TableCell align="right">P95 (ticks)</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {comparison.data.runs.flatMap((run) =>
                      run.metrics.byInitialPriority.map((group) => (
                        <TableRow key={`${run.runId}-${group.initialPriority}`}>
                          <TableCell component="th" scope="row">
                            <PolicyLabel run={run} />
                          </TableCell>
                          <TableCell align="right">
                            {group.initialPriority}
                          </TableCell>
                          <TableCell align="right">
                            {group.completedTaskCount}
                          </TableCell>
                          <TableCell align="right">
                            {formatValue(group.waitingTime.mean)}
                          </TableCell>
                          <TableCell align="right">
                            {formatValue(group.waitingTime.p95)}
                          </TableCell>
                        </TableRow>
                      )),
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
              <PriorityWaitingChart runs={comparison.data.runs} />
            </Stack>
          </RevealSection>
          <RevealSection id="recorregut">
            <Box sx={{ mb: 3 }}>
              <Typography
                variant="overline"
                sx={{
                  color: colors.green,
                  fontWeight: 800,
                  letterSpacing: '0.15em',
                }}
              >
                03 / TASCA A TASCA
              </Typography>
              <Typography component="h2" variant="h5">
                Recorregut
              </Typography>
              <Typography color="text.secondary">
                Reprodueix els esdeveniments guardats i observa la mateixa
                posició a la línia temporal.
              </Typography>
            </Box>
            <TaskTimeline
              runs={comparison.data.runs}
              workerCount={comparison.data.scenarioSnapshot.workers.count}
              tasks={comparison.data.scenarioSnapshot.tasks}
            />
          </RevealSection>
        </>
      )}
    </Stack>
  );
}
