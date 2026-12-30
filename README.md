# QueueScope

QueueScope és una plataforma web per definir càrregues sintètiques de tasques asíncrones i comparar polítiques de planificació en condicions controlades i reproduïbles.

El projecte és un monorepositori amb una API REST basada en NestJS, una aplicació web React i dos paquets TypeScript independents per al motor de simulació i els contractes compartits. El nucli pot generar càrregues reproduïbles, executar FIFO, prioritat estricta o prioritat amb envelliment i calcular mètriques agregades. Les fases 5 i 6 completen el primer recorregut local des de la creació d'un escenari fins a la comparació persistida de les tres polítiques a la interfície web.

La ruta `/ajuda` explica el recorregut, les polítiques i les mètriques amb llenguatge planer. Des de l'inici es pot crear un exemple guiat de tres tasques i un worker. A la seva fitxa, compara FIFO amb prioritat estricta per observar un ordre de despatx diferent. L'exemple queda desat com un escenari manual i no modifica les regles del motor.

La portada inclou una demostració visual de la cua, el despatx i dos workers. El selector FIFO / prioritat estricta mostra quin paquet sortiria primer amb la mateixa càrrega. La reproducció es pot pausar o reiniciar i disposa d'una vista estàtica per a moviment reduït. `docs/architecture/home-laboratory.md` descriu les dades il·lustratives i com verificar-les.

## Requisits

- Node.js 24 LTS
- npm 11 o posterior
- Docker amb Docker Compose per executar PostgreSQL localment

La versió de Node està fixada a `.nvmrc` i `.node-version`. Amb `fnm`, es pot activar amb `fnm use 24` després d'aplicar la configuració del gestor a la terminal.

## Preparació de l'entorn

1. Instal·la les dependències des de l'arrel amb `npm install`.
2. Copia `.env.example` a `apps/api/.env` i `apps/web/.env.example` a `apps/web/.env`. Adapta els valors si cal. No versionis aquests fitxers.
3. Compila els paquets compartits amb `npm run build --workspace @queuescope/contracts` i `npm run build --workspace @queuescope/simulation-engine`.
4. Genera el client de Prisma amb `npm run db:generate --workspace @queuescope/api`. Repeteix aquest pas quan canviï `schema.prisma`, amb l'API aturada.
5. Inicia PostgreSQL amb `docker compose up -d postgres`.
6. Aplica les migracions amb `npm run db:migrate --workspace @queuescope/api`.
7. Executa l'API amb `npm run dev --workspace @queuescope/api`.
8. Executa el frontend en una altra terminal amb `npm run dev --workspace @queuescope/web`.

Les proves manuals de l'API estan explicades a `docs/architecture/api-and-persistence.md`. El primer recorregut web està descrit a `docs/architecture/web-interface.md`. Per veure les taules i les files també es pot executar `npm run db:studio --workspace @queuescope/api`.

La configuració preparada per a Vercel, Render i Neon i els passos que encara s'han de validar estan descrits a `docs/architecture/deployment.md`. No s'han d'introduir credencials en fitxers versionats.

Per provar el laboratori de decisions, crea una comparació nova i obre la seva pàgina de resultats. A «Línia temporal per worker», selecciona una política i avança esdeveniment a esdeveniment. La vista mostra entrada, cua, workers, tasques acabades i el motiu de cada despatx. Les comparacions creades abans de la migració de la traça continuen mostrant la línia temporal estàtica. `docs/architecture/visual-identity.md` explica la lectura de la vista.

La pantalla de resultats es divideix en «Resum», «Anàlisi» i «Recorregut». Els enllaços de la capçalera permeten anar directament a cada part. El cursor de la línia temporal segueix l'esdeveniment actiu del reproductor sense modificar les mètriques. `docs/architecture/results-experience.md` descriu les dades i un cas manual per comparar dues decisions.

El replay presenta els esdeveniments en un diorama amb cinta, desviador i estacions. `docs/architecture/results-diorama.md` explica la representació i la càrrega que diferencia FIFO de prioritat estricta.

El frontend agrupa el codi per funcionalitat a `apps/web/src/features`. `docs/architecture/frontend-boundaries.md` descriu els dos recorreguts principals i les fronteres entre UI, adaptadors HTTP, contractes i motor.

El [dossier d'evidències tècniques](docs/architecture/technical-evidence-handoff.md) recull els documents, exemples i referències de codi per al traspàs a la memòria.

| Servei         | Adreça                       |
| -------------- | ---------------------------- |
| Web            | http://localhost:5173        |
| API            | http://localhost:3000        |
| Swagger        | http://localhost:3000/docs   |
| Salut de l'API | http://localhost:3000/health |
| PostgreSQL     | localhost:5432               |

## Comprovacions de qualitat

Els mateixos comandaments s'executen localment i a GitHub Actions:

```bash
npm run format:check
npm run lint
npm run typecheck
npm test
npm run build
```

## Estructura

```text
apps/
  api/                    API NestJS
  web/                    Aplicació React i Vite
packages/
  simulation-engine/      Motor TypeScript independent
  contracts/              Contractes compartits
docs/                     Arquitectura, exemples i captures de la demostració
infra/                    Configuració d'infraestructura
scripts/                  Automatitzacions reproduïbles
```

## Variables d'entorn

`DATABASE_URL` i `DIRECT_URL` configuren les connexions de PostgreSQL. `CORS_ORIGIN`, `PORT`, `MAX_SCENARIO_TASKS` i `NODE_ENV` pertanyen a l'API. `VITE_API_URL` és una configuració pública del navegador i no pot contenir secrets.

## Progrés

| Fase                       | Estat      | Evidència                                                                                  | Bloquejos | Pròxima acció                              |
| -------------------------- | ---------- | ------------------------------------------------------------------------------------------ | --------- | ------------------------------------------ |
| 0. Inicialització          | Completada | Instal·lació, format, lint, typecheck, tests, build, Compose i endpoints mínims verificats |           |                                            |
| 1. Domini                  | Completada | Contractes Zod, regles documentades, exemples JSON i proves automatitzades                 |           |                                            |
| 2. Motor FIFO              | Completada | Temps virtual, cua d'esdeveniments, FIFO i 13 proves del motor                             |           |                                            |
| 3. Polítiques              | Completada | Prioritat estricta, envelliment, factoria i 35 proves del motor                            |           |                                            |
| 4. Generador i mètriques   | Completada | Generació amb llavor, mètriques agregades, 58 proves del motor i 11 de contractes          |           |                                            |
| 5. API i persistència      | Completada | Escenaris, comparacions, previsualització, migracions i persistència verificats            |           |                                            |
| 6. Interfície funcional    | Completada | Flux web de creació, previsualització, comparació i recuperació verificat                  |           |                                            |
| 7. Visualització           | Completada | Dos gràfics interpretables verificats amb les taules de valors exactes                     |           |                                            |
| 8. Identitat visual        | Completada | Marca, quatre rutes, línia temporal, reproducció i revisió mòbil verificades               |           |                                            |
| 9. Qualitat i desplegament | En curs    | Primera connexió pública entre Vercel i Render verificada                                  |           | Verificar el flux final i l'arrencada neta |
| 10. Entrega                | Pendent    |                                                                                            |           |                                            |
| 11. Vídeo                  | Pendent    |                                                                                            |           |                                            |
