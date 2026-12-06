import { Box, Button, Stack, Typography } from '@mui/material';
import { useEffect, useState, type ReactNode } from 'react';
import { Link as RouterLink } from 'react-router';

import './laboratory-hero.css';

type DemoPolicy = 'fifo' | 'strict-priority';

const phaseDurations = [1500, 1700, 1600, 1400, 1900, 1700, 2200];

const phaseNames = [
  'Arribada',
  'En espera',
  'Decisió',
  'Despatx',
  'Processant',
  'Següent tasca',
  'Completada',
] as const;

function Parcel({
  id,
  x,
  y,
  selected = false,
  dimmed = false,
  reducedMotion,
}: {
  id: string;
  x: number;
  y: number;
  selected?: boolean;
  dimmed?: boolean;
  reducedMotion: boolean;
}) {
  return (
    <g
      className={`lab-parcel${selected ? ' lab-parcel--selected' : ''}${dimmed ? ' lab-parcel--dimmed' : ''}`}
      style={{
        transform: `translate(${x}px, ${y}px)`,
        transition: reducedMotion
          ? 'none'
          : 'transform 1150ms cubic-bezier(.22,.7,.2,1), opacity 400ms ease',
      }}
    >
      <ellipse cx="0" cy="19" rx="33" ry="13" fill="#071710" opacity=".55" />
      <path
        d="M-29 -12 L-5 -24 L29 -12 L5 0 Z"
        fill={selected ? '#D8F4BD' : '#D8E9CC'}
        stroke="#EAF8DD"
        strokeWidth="1.5"
      />
      <path
        d="M-29 -12 L5 0 L5 20 L-29 7 Z"
        fill={selected ? '#78C590' : '#8BAF99'}
        stroke="#EAF8DD"
        strokeWidth="1.2"
      />
      <path
        d="M5 0 L29 -12 L29 7 L5 20 Z"
        fill={selected ? '#367D59' : '#456E5C'}
        stroke="#EAF8DD"
        strokeWidth="1.2"
      />
      <text
        x="-1"
        y="-6"
        textAnchor="middle"
        fill="#173A2D"
        fontSize="16"
        fontWeight="800"
        transform="rotate(-8)"
      >
        {id}
      </text>
    </g>
  );
}

function Station({
  x,
  y,
  label,
  active,
  status,
}: {
  x: number;
  y: number;
  label: string;
  active: boolean;
  status: string;
}) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx="7" cy="63" rx="92" ry="34" fill="#06150F" opacity=".55" />
      <path
        d="M-74 -34 L-28 -65 L73 -37 L27 -7 Z"
        fill="#607B68"
        stroke="#A2BAA3"
        strokeWidth="2"
      />
      <path
        d="M-74 -34 L27 -7 L27 48 L-74 17 Z"
        fill="#263D34"
        stroke="#7C9B84"
        strokeWidth="2"
      />
      <path
        d="M27 -7 L73 -37 L73 20 L27 48 Z"
        fill="#142B22"
        stroke="#678775"
        strokeWidth="2"
      />
      <path
        d="M-50 -17 L12 1 L12 26 L-50 7 Z"
        fill={active ? '#A6F1B4' : '#101F1A'}
        stroke={active ? '#BFF9C5' : '#647F6C'}
        strokeWidth="2"
      />
      <path
        d="M-37 -9 L-1 2"
        stroke={active ? '#235C41' : '#50675A'}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle
        cx="48"
        cy="-16"
        r="9"
        fill={active ? '#B7F6BD' : '#4C6659'}
        className={active ? 'lab-station-light' : undefined}
      />
      <text
        x="0"
        y="84"
        textAnchor="middle"
        fill="#F2F4E9"
        fontSize="18"
        fontWeight="800"
      >
        {label}
      </text>
      <text
        x="0"
        y="105"
        textAnchor="middle"
        fill={active ? '#C3F4C8' : '#ACBEB1'}
        fontSize="14"
      >
        {status}
      </text>
    </g>
  );
}

function LaboratoryScene({
  policy,
  phase,
  reducedMotion,
}: {
  policy: DemoPolicy;
  phase: number;
  reducedMotion: boolean;
}) {
  const fifo = policy === 'fifo';
  const chosen = fifo ? 'T3' : 'T4';
  const other = fifo ? 'T4' : 'T3';
  const chosenStart = fifo ? { x: 525, y: 322 } : { x: 587, y: 300 };
  const waitingStart = fifo ? { x: 587, y: 300 } : { x: 525, y: 322 };
  const chosenPosition =
    phase < 2
      ? phase === 0
        ? { x: chosenStart.x - 95, y: chosenStart.y + 35 }
        : chosenStart
      : phase === 2
        ? chosenStart
        : phase === 3
          ? { x: 716, y: 253 }
          : phase === 4
            ? { x: 815, y: 182 }
            : { x: 963, y: 125 };
  const otherPosition =
    phase === 0
      ? { x: waitingStart.x - 95, y: waitingStart.y + 35 }
      : phase < 5
        ? waitingStart
        : phase === 5
          ? { x: 815, y: 182 }
          : { x: 996, y: 149 };
  const workerOneActive = phase < 2 || phase === 4 || phase === 5;

  return (
    <svg
      className="lab-hero__art"
      viewBox="0 0 1040 550"
      role="img"
      aria-label={`Instal·lació de demostració: ${chosen} surt primer de la cua amb ${fifo ? 'FIFO' : 'prioritat estricta'}. Dos workers processen tasques.`}
    >
      <defs>
        <linearGradient id="lab-floor" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#466A55" />
          <stop offset=".55" stopColor="#294B3B" />
          <stop offset="1" stopColor="#173B2D" />
        </linearGradient>
        <linearGradient id="lab-belt" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#9DB9A3" />
          <stop offset=".45" stopColor="#466E59" />
          <stop offset="1" stopColor="#173628" />
        </linearGradient>
        <filter id="lab-glow">
          <feGaussianBlur stdDeviation="8" />
        </filter>
        <pattern
          id="lab-tiles"
          width="48"
          height="32"
          patternUnits="userSpaceOnUse"
          patternTransform="skewY(-12)"
        >
          <path
            d="M48 0H0V32"
            fill="none"
            stroke="#B6D1B4"
            strokeOpacity=".12"
            strokeWidth="1"
          />
        </pattern>
      </defs>
      <ellipse
        cx="700"
        cy="378"
        rx="390"
        ry="155"
        fill="#071B11"
        opacity=".4"
        filter="url(#lab-glow)"
      />
      <path
        d="M215 263 L782 72 L1058 309 L488 543 Z"
        fill="url(#lab-floor)"
        stroke="#759F7E"
        strokeWidth="3"
      />
      <path d="M215 263 L782 72 L1058 309 L488 543 Z" fill="url(#lab-tiles)" />
      <path d="M488 543 L1058 309 L1058 341 L488 574 Z" fill="#102B20" />
      <path d="M215 263 L488 543 L488 574 L215 293 Z" fill="#183728" />
      <path
        d="M265 411 L596 291 L707 267"
        fill="none"
        stroke="#10291D"
        strokeWidth="58"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M265 411 L596 291 L707 267"
        fill="none"
        stroke="url(#lab-belt)"
        strokeWidth="43"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M302 397 L596 291"
        fill="none"
        stroke="#C4E1BE"
        strokeWidth="2"
        strokeDasharray="8 12"
        opacity=".65"
      />
      <path
        d="M708 267 L812 179 M708 267 L861 372"
        fill="none"
        stroke="#10291D"
        strokeWidth="48"
        strokeLinecap="round"
      />
      <path
        d="M708 267 L812 179 M708 267 L861 372"
        fill="none"
        stroke="#60866A"
        strokeWidth="34"
        strokeLinecap="round"
      />
      <path
        d="M850 174 L970 122 M906 378 L1026 420"
        fill="none"
        stroke="#3D654C"
        strokeWidth="27"
        strokeLinecap="round"
      />
      <path
        d="M710 268 L812 179"
        fill="none"
        stroke="#C0F9B8"
        strokeWidth={phase >= 2 && phase <= 4 ? 12 : 3}
        strokeLinecap="round"
        opacity={phase >= 2 && phase <= 4 ? 0.88 : 0.3}
        className="lab-route"
      />
      <path
        d="M710 268 L812 179"
        fill="none"
        stroke="#D4FFD0"
        strokeWidth="22"
        strokeLinecap="round"
        opacity={phase >= 2 && phase <= 4 ? 0.5 : 0}
        filter="url(#lab-glow)"
        className="lab-route"
      />
      <g transform="translate(700 268)">
        <ellipse cy="39" rx="82" ry="30" fill="#06170E" opacity=".55" />
        <path
          d="M-62 -14 L-5 -52 L60 -25 L6 11 Z"
          fill="#A4BFA4"
          stroke="#D9E7C8"
          strokeWidth="2"
        />
        <path
          d="M-62 -14 L6 11 L6 53 L-62 26 Z"
          fill="#365F45"
          stroke="#9AB69A"
          strokeWidth="2"
        />
        <path
          d="M6 11 L60 -25 L60 16 L6 53 Z"
          fill="#183C2B"
          stroke="#759781"
          strokeWidth="2"
        />
        <path
          d="M-32 -11 L8 -36 L38 -25 L-1 1 Z"
          fill={phase >= 2 && phase <= 4 ? '#C6F8BC' : '#435F4C'}
          stroke="#D9EBCB"
          strokeWidth="2"
          className="lab-route"
        />
        <text
          x="0"
          y="81"
          textAnchor="middle"
          fill="#E6F3E2"
          fontSize="17"
          fontWeight="800"
        >
          DESPATX
        </text>
      </g>
      <Station
        x={839}
        y={179}
        label="Worker 1"
        active={workerOneActive}
        status={
          phase < 2
            ? 'T1 · ocupat'
            : phase === 4
              ? `${chosen} · processant`
              : phase === 5
                ? `${other} · processant`
                : 'Disponible'
        }
      />
      <Station x={895} y={362} label="Worker 2" active status="T2 · ocupat" />
      <g>
        <path
          d="M465 360 L465 391 L628 334 L628 303"
          fill="none"
          stroke="#C5DEB8"
          strokeOpacity=".55"
          strokeWidth="2"
        />
        <text x="505" y="405" fill="#E6F2DD" fontSize="18" fontWeight="800">
          CUA D'ESPERA
        </text>
      </g>
      <text
        x="980"
        y="85"
        textAnchor="end"
        fill="#E6F2DD"
        fontSize="18"
        fontWeight="800"
      >
        SORTIDA
      </text>
      <Parcel
        id={chosen}
        x={chosenPosition.x}
        y={chosenPosition.y}
        selected={phase >= 2}
        reducedMotion={reducedMotion}
      />
      <Parcel
        id={other}
        x={otherPosition.x}
        y={otherPosition.y}
        dimmed={phase >= 2 && phase < 5}
        reducedMotion={reducedMotion}
      />
      {phase < 2 && (
        <Parcel id="T1" x={824} y={167} reducedMotion={reducedMotion} />
      )}
      <Parcel id="T2" x={880} y={345} reducedMotion={reducedMotion} />
    </svg>
  );
}

export function LaboratoryHero({ header }: { header: ReactNode }) {
  const [policy, setPolicy] = useState<DemoPolicy>('fifo');
  const [phase, setPhase] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const preference = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!preference) return;
    const sync = () => setReducedMotion(preference.matches);
    sync();
    preference.addEventListener('change', sync);
    return () => preference.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    const element = document.getElementById('laboratory-hero');
    if (!element || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(([entry]) =>
      setVisible(entry?.isIntersecting ?? false),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (paused || reducedMotion || !visible) return;
    const timer = window.setTimeout(
      () => setPhase((current) => (current + 1) % phaseNames.length),
      phaseDurations[phase],
    );
    return () => window.clearTimeout(timer);
  }, [paused, reducedMotion, visible, phase]);

  const chosen = policy === 'fifo' ? 'T3' : 'T4';
  const other = policy === 'fifo' ? 'T4' : 'T3';
  const reason =
    policy === 'fifo'
      ? 'T3 ha arribat abans a la cua.'
      : 'T4 té la prioritat inicial més alta.';
  const displayPhase = reducedMotion ? 2 : phase;
  const description =
    displayPhase === 0
      ? 'T3 i T4 arriben mentre T1 i T2 ocupen els workers.'
      : displayPhase === 1
        ? 'T3 i T4 esperen que un worker quedi disponible.'
        : displayPhase === 5
          ? `${chosen} ha acabat. ${other} passa al Worker 1.`
          : displayPhase === 6
            ? `${chosen} i ${other} han acabat. El Worker 1 torna a estar disponible.`
            : `${chosen} surt primer. ${reason}`;

  return (
    <Box
      id="laboratory-hero"
      component="section"
      className="lab-hero"
      aria-labelledby="home-title"
    >
      <Box sx={{ position: 'relative', zIndex: 4 }}>{header}</Box>
      <div className="lab-hero__scene">
        <LaboratoryScene
          policy={policy}
          phase={displayPhase}
          reducedMotion={reducedMotion}
        />
      </div>
      <div className="lab-hero__shade" aria-hidden="true" />
      <Stack className="lab-hero__content" spacing={3}>
        <Typography variant="overline" className="lab-hero__eyebrow">
          LABORATORI DE PLANIFICACIÓ · DEMOSTRACIÓ
        </Typography>
        <Typography
          id="home-title"
          component="h1"
          variant="h1"
          className="lab-hero__title"
        >
          Cada tasca té el seu torn.<span>Tu tries l'ordre.</span>
        </Typography>
        <Typography className="lab-hero__summary">
          Una tasca arriba. La cua espera. Una regla decideix quin paquet passa
          al worker. Prova les polítiques i descobreix com canvia l'espera.
        </Typography>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1.5}
          className="lab-hero__actions"
        >
          <Button
            component={RouterLink}
            to="/scenarios/new"
            variant="contained"
            size="large"
          >
            Crea un escenari →
          </Button>
          <Button
            component="a"
            href="#escenaris"
            variant="outlined"
            size="large"
            className="lab-hero__secondary"
          >
            Explora els escenaris
          </Button>
        </Stack>
      </Stack>
      <div className="lab-hero__controls">
        <Stack
          direction="row"
          spacing={1}
          sx={{ alignItems: 'center', flexWrap: 'wrap' }}
          useFlexGap
        >
          <Typography className="lab-hero__control-label">
            MATEIXA CÀRREGA, DUES REGLES
          </Typography>
          <Button
            size="small"
            variant={policy === 'fifo' ? 'contained' : 'outlined'}
            aria-pressed={policy === 'fifo'}
            onClick={() => {
              setPolicy('fifo');
              setPhase(0);
            }}
          >
            FIFO
          </Button>
          <Button
            size="small"
            variant={policy === 'strict-priority' ? 'contained' : 'outlined'}
            aria-pressed={policy === 'strict-priority'}
            onClick={() => {
              setPolicy('strict-priority');
              setPhase(0);
            }}
          >
            Prioritat estricta
          </Button>
          {!reducedMotion && (
            <Button
              size="small"
              variant="text"
              onClick={() => setPaused((current) => !current)}
              aria-label={
                paused ? 'Reprodueix la demostració' : 'Pausa la demostració'
              }
            >
              {paused ? 'Reprodueix' : 'Pausa'}
            </Button>
          )}
          <Button
            size="small"
            variant="text"
            onClick={() => {
              setPhase(0);
              setPaused(true);
            }}
            aria-label="Torna a l'inici de la demostració"
          >
            Reinicia
          </Button>
        </Stack>
        <Typography className="lab-hero__readout" aria-live="polite">
          <strong>{phaseNames[displayPhase]}</strong> · {description}
          {reducedMotion && ' Selecciona una política per comparar la decisió.'}
        </Typography>
      </div>
    </Box>
  );
}
