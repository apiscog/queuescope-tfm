# Preparació del desplegament

La fase 9 manté el monorepositori a GitHub i separa l'execució de la web, l'API i la base de dades. Aquesta configuració està preparada al repositori, però el desplegament real només es podrà donar per verificat després de crear els projectes i provar les seves adreces públiques.

```text
Navegador → Vercel (React) → Render Frankfurt (NestJS) → Neon Europa (PostgreSQL)
```

## Configuració versionada

- `vercel.json` construeix `packages/contracts` i `apps/web` des de l'arrel i publica `apps/web/dist`. La regla de reescriptura permet obrir directament `/scenarios/:id` i `/comparisons/:id`.
- `render.yaml` defineix un únic servei Node a Frankfurt. Instal·la les dependències del monorepositori, genera el client de Prisma, compila els paquets necessaris i l'API. Abans d'escoltar peticions, aplica `prisma migrate deploy`. Aquesta ordre és idempotent.
- `.node-version` i el rang de `package.json` fixen Node 24. Render llegeix la versió del repositori.

El pla gratuït de Render no ofereix la comanda separada de preparació prèvia al desplegament. Per això la migració forma part de la comanda d'inici. Si falla, l'API no s'inicia i l'error queda visible als registres de Render. No s'han d'editar les taules manualment.

## Variables i secrets

| Servei | Variable             | Valor que cal configurar                                     |
| ------ | -------------------- | ------------------------------------------------------------ |
| Render | `DATABASE_URL`       | Connexió agrupada de Neon, amb `-pooler` al nom del servidor |
| Render | `DIRECT_URL`         | Connexió directa de Neon per a les migracions                |
| Render | `CORS_ORIGIN`        | Origen HTTPS exacte de la web de Vercel, sense barra final   |
| Render | `NODE_ENV`           | `production`, definit a `render.yaml`                        |
| Render | `MAX_SCENARIO_TASKS` | `1000`, definit a `render.yaml`                              |
| Render | `PORT`               | Assignat automàticament per Render                           |
| Vercel | `VITE_API_URL`       | Adreça HTTPS pública de Render, sense barra final            |

Les connexions de Neon i `CORS_ORIGIN` es demanen com a variables privades durant la creació del servei a Render. Si el servei ja existeix, s'han d'afegir al seu panell de variables. No s'han de copiar en fitxers versionats, captures o missatges. `VITE_API_URL` es publica al JavaScript del navegador i només pot contenir l'adreça pública de l'API.

## Ordre de posada en marxa

1. Crea un projecte Neon en una regió europea propera a Frankfurt. Copia la connexió agrupada i la directa als camps privats de Render.
2. Crea el servei Render a partir de `render.yaml` i de la branca `main`. Mantén l'arrel del servei al directori arrel del repositori perquè els npm workspaces i el lockfile siguin accessibles.
3. Assigna temporalment a `CORS_ORIGIN` l'origen previst de Vercel. Quan Vercel proporcioni el domini definitiu, actualitza el valor exacte i torna a desplegar Render.
4. Crea un projecte Vercel connectat al mateix repositori i a `main`. Configura el directori arrel del projecte com l'arrel del repositori perquè utilitzi `vercel.json`. Defineix `VITE_API_URL` amb l'adreça de Render i desplega.
5. Comprova `/health` i `/docs` a Render. Obre la web de Vercel i completa el recorregut: previsualitzar, desar, comparar dues o tres polítiques i tornar a obrir la comparació per URL directa.
6. Després de la inactivitat, obre `/health` abans de la demostració i repeteix una consulta a la web. L'espera de connexió no és una mètrica de la simulació.

## Comprovacions i limitacions

La [documentació de Render Free](https://render.com/docs/free) indica que un servei sense trànsit durant 15 minuts s'atura i que reactivar-lo pot trigar prop d'un minut. La [documentació de Neon](https://neon.com/docs/manage/computes) descriu la suspensió de la base de dades després d'un període d'inactivitat. La web mostra un avís addicional si una petició continua pendent després de vuit segons. Els ticks virtuals i les mètriques no canvien per aquesta espera.

La [documentació de Vercel per a Vite](https://vercel.com/docs/frameworks/frontend/vite) requereix una reescriptura per a les rutes directes d'una SPA. La [documentació de Prisma amb Neon](https://docs.prisma.io/docs/orm/v6/overview/databases/neon) recomana separar la connexió agrupada d'execució de la connexió directa de migracions.

La primera posada en marxa va permetre obrir la web de Vercel i carregar el llistat d'escenaris a través de l'API de Render. En aquella comprovació es va corregir la configuració de l'origen permès. Per tancar el lliurament, cal identificar el commit desplegat i registrar una prova pública completa, des de la creació fins a la reobertura d'una comparació. També queda per comprovar l'arrencada des d'un checkout net.

Les condicions dels plans gratuïts s'han consultat el 2 de desembre de 2026. Cal tornar-les a comprovar abans de la gravació.
