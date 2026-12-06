import { Box, Button, Link, Paper, Stack, Typography } from '@mui/material';
import { useEffect } from 'react';
import { Link as RouterLink, useLocation } from 'react-router';

import { GuidedExampleButton } from '../scenarios/GuidedExampleButton';
import { colors } from '../../theme';

const steps = [
  [
    '1. Prepara una càrrega',
    'Un escenari indica quines tasques arriben, quan arriben i quants workers les poden atendre.',
  ],
  [
    '2. Tria les regles',
    'Selecciona dues o més polítiques. Cadascuna rep una còpia de la mateixa càrrega.',
  ],
  [
    '3. Observa el recorregut',
    'La simulació avança en temps virtual. Les tasques esperen, passen a un worker i acaben.',
  ],
  [
    '4. Llegeix els resultats',
    'Compara el temps d’espera i l’ús dels workers. Les conclusions corresponen a aquest escenari.',
  ],
];

const questions = [
  [
    'Què està simulant QueueScope?',
    'Una cua de tasques sintètiques que s’han d’assignar a workers. No envia treball real a un servidor ni mesura el seu rendiment.',
  ],
  [
    'Per què comparar la mateixa càrrega?',
    'Així les diferències observades provenen de la regla de selecció i no de tasques diferents.',
  ],
  [
    'Un nombre de prioritat més gran vol dir més urgència?',
    'Sí. La prioritat estricta selecciona primer el valor més alt entre les tasques pendents. Una tasca que ja ha començat no s’interromp.',
  ],
  [
    'Per què FIFO i prioritat poden donar el mateix resultat?',
    'Si només hi ha una tasca pendent quan un worker queda lliure, totes dues polítiques la seleccionen. Cal competència a la cua per veure diferències.',
  ],
  [
    'Què canvia la llavor?',
    'La llavor fixa els nombres aleatoris del generador. Amb els mateixos paràmetres i la mateixa llavor s’obté la mateixa llista de tasques.',
  ],
];

const terms = [
  [
    'escenari',
    'Escenari',
    'Conjunt de tasques i workers que es farà servir com a punt de partida de la comparació.',
  ],
  [
    'tasca',
    'Tasca',
    'Unitat de treball amb arribada, durada estimada i prioritat inicial.',
  ],
  [
    'cua',
    'Cua',
    'Tasques que ja han arribat i encara esperen que un worker les comenci.',
  ],
  [
    'worker',
    'Worker',
    'Unitat de treball disponible per processar una tasca cada vegada.',
  ],
  [
    'tick',
    'Tick',
    'Unitat de temps virtual de la simulació. No equival necessàriament a un segon real.',
  ],
  [
    'llavor',
    'Llavor',
    'Nombre que permet repetir exactament una càrrega generada amb els mateixos paràmetres.',
  ],
  [
    'politica',
    'Política',
    'Regla que decideix quina tasca pendent comença quan hi ha un worker lliure.',
  ],
  [
    'fifo',
    'FIFO',
    'Primer en arribar, primer en ser atès. Si dues tasques arriben alhora, es manté l’ordre estable definit en l’escenari.',
  ],
  [
    'prioritat',
    'Prioritat estricta',
    'Selecciona el valor de prioritat més alt entre les tasques pendents. En cas d’empat, segueix l’ordre FIFO.',
  ],
  [
    'envelliment',
    'Envelliment',
    'Augmenta la prioritat efectiva un punt per cada interval complet d’espera, fins al màxim de 9. Pot evitar que una tasca de prioritat baixa esperi indefinidament.',
  ],
  [
    'espera',
    'Temps d’espera',
    'Ticks entre l’arribada d’una tasca i el començament del seu servei.',
  ],
  [
    'mediana',
    'Mediana',
    'Valor central de les esperes ordenades. Amb un nombre parell de tasques, és la mitjana dels dos valors centrals.',
  ],
  [
    'p95',
    'P95',
    'Valor de l’espera que deixa almenys el 95 % de les observacions iguals o per sota. Amb molt poques tasques pot coincidir amb el màxim.',
  ],
  [
    'throughput',
    'Tasques per tick',
    'Nombre de tasques acabades dividit pel temps virtual transcorregut des de la primera arribada fins a l’última finalització.',
  ],
  [
    'utilitzacio',
    'Utilització',
    'Percentatge del temps disponible dels workers durant el qual han estat ocupats.',
  ],
];

export function HelpPage() {
  const { hash } = useLocation();
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash]);

  return (
    <Stack spacing={5}>
      <Box>
        <Typography
          variant="overline"
          sx={{ color: colors.green, fontWeight: 800 }}
        >
          GUIA DEL LABORATORI
        </Typography>
        <Typography component="h1" variant="h4" gutterBottom>
          Entén què passa a la cua
        </Typography>
        <Typography color="text.secondary" sx={{ maxWidth: 760 }}>
          QueueScope et deixa provar regles diferents sobre les mateixes
          tasques. Comença amb un exemple petit i observa quina tasca passa
          primer a un worker.
        </Typography>
      </Box>
      <Paper
        variant="outlined"
        sx={{ p: { xs: 2.5, sm: 4 }, bgcolor: '#E9F0E8' }}
      >
        <Stack spacing={2}>
          <Typography component="h2" variant="h5">
            Prova-ho amb tres tasques
          </Typography>
          <Typography>
            T-01 ocupa l’únic worker fins al tick 4. T-02 i T-03 arriben al tick
            1 i esperen. FIFO tria T-02 perquè va abans a la cua. Prioritat
            estricta tria T-03 perquè té prioritat 5, superior a la prioritat 1
            de T-02.
          </Typography>
          <GuidedExampleButton />
          <Typography variant="body2" color="text.secondary">
            Després de crear-lo, deixa seleccionades FIFO i prioritat estricta i
            prem «Executa la comparació».
          </Typography>
        </Stack>
      </Paper>
      <Box component="section" aria-labelledby="steps-title">
        <Typography id="steps-title" component="h2" variant="h5" gutterBottom>
          Quatre passos per començar
        </Typography>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' },
            gap: 2,
          }}
        >
          {steps.map(([title, detail]) => (
            <Paper key={title} variant="outlined" sx={{ p: 2.5 }}>
              <Typography component="h3" variant="h6" gutterBottom>
                {title}
              </Typography>
              <Typography color="text.secondary">{detail}</Typography>
            </Paper>
          ))}
        </Box>
      </Box>
      <Box component="section" aria-labelledby="faq-title">
        <Typography id="faq-title" component="h2" variant="h5" gutterBottom>
          Preguntes freqüents
        </Typography>
        <Stack spacing={2}>
          {questions.map(([question, answer]) => (
            <Paper key={question} variant="outlined" sx={{ p: 2.5 }}>
              <Typography component="h3" variant="h6" gutterBottom>
                {question}
              </Typography>
              <Typography color="text.secondary">{answer}</Typography>
            </Paper>
          ))}
        </Stack>
      </Box>
      <Box component="section" aria-labelledby="glossary-title">
        <Typography
          id="glossary-title"
          component="h2"
          variant="h5"
          gutterBottom
        >
          Glossari
        </Typography>
        <Box
          component="dl"
          sx={{
            m: 0,
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' },
            gap: 2,
          }}
        >
          {terms.map(([id, name, definition]) => (
            <Paper
              key={id}
              id={id}
              variant="outlined"
              sx={{ p: 2.5, scrollMarginTop: 110 }}
            >
              <Typography component="dt" variant="h6">
                {name}
              </Typography>
              <Typography component="dd" color="text.secondary" sx={{ m: 0 }}>
                {definition}
              </Typography>
            </Paper>
          ))}
        </Box>
      </Box>
      <Stack
        direction="row"
        spacing={2}
        sx={{ alignItems: 'center', flexWrap: 'wrap' }}
      >
        <Button component={RouterLink} to="/scenarios/new" variant="contained">
          Crea un escenari propi
        </Button>
        <Link component={RouterLink} to="/">
          Torna als escenaris
        </Link>
      </Stack>
    </Stack>
  );
}
