import { Typography } from '@mui/material';
import { useEffect, useState } from 'react';

export function DelayedApiHint() {
  const [delayed, setDelayed] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setDelayed(true), 8000);
    return () => window.clearTimeout(timer);
  }, []);

  if (!delayed) return null;

  return (
    <Typography role="status" variant="body2" color="text.secondary">
      El servidor pot estar-se reactivant després d'un període d'inactivitat.
      Aquesta espera és de la connexió i no forma part dels ticks simulats.
    </Typography>
  );
}
