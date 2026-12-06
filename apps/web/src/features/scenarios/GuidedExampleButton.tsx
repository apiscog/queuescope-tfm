import { Alert, Button, Stack, Typography } from '@mui/material';
import type { Scenario } from '@queuescope/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';

import { createScenario } from './api';

function guidedScenario(): Scenario {
  return {
    id: `guided-${crypto.randomUUID()}`,
    name: 'Exemple guiat: tres tasques',
    timeUnit: 'tick',
    workers: { count: 1 },
    tasks: [
      {
        id: 'T-01',
        sequence: 0,
        type: 'llarga',
        arrivalTime: 0,
        serviceDuration: 4,
        initialPriority: 1,
      },
      {
        id: 'T-02',
        sequence: 1,
        type: 'normal',
        arrivalTime: 1,
        serviceDuration: 3,
        initialPriority: 1,
      },
      {
        id: 'T-03',
        sequence: 2,
        type: 'urgent',
        arrivalTime: 1,
        serviceDuration: 1,
        initialPriority: 5,
      },
    ],
    source: { kind: 'manual' },
    createdAt: new Date().toISOString(),
  };
}

export function GuidedExampleButton() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const creation = useMutation({
    mutationFn: createScenario,
    onSuccess: (scenario) => {
      void queryClient.invalidateQueries({ queryKey: ['scenarios'] });
      navigate(`/scenarios/${encodeURIComponent(scenario.id)}`);
    },
  });

  return (
    <Stack spacing={1} sx={{ alignItems: 'flex-start' }}>
      <Button
        variant="outlined"
        onClick={() => creation.mutate(guidedScenario())}
        disabled={creation.isPending}
      >
        {creation.isPending ? 'Creant l’exemple…' : 'Crea un exemple guiat'}
      </Button>
      <Typography variant="body2" color="text.secondary">
        Desa tres tasques de prova. Després podràs comparar FIFO i prioritat
        estricta.
      </Typography>
      {creation.isError && (
        <Alert severity="error">{creation.error.message}</Alert>
      )}
    </Stack>
  );
}
