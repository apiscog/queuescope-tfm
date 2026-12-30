# Evidències tècniques del prototip

## Finalitat

Aquest document traspassa fonts i resultats verificables a l'agent que treballa en el repositori de la memòria. No és un capítol de la memòria, una presentació ni un guió de vídeo. El comentari del professor sobre la PAC3 demana evidenciar millor la complexitat tècnica real del motor, la gestió d'esdeveniments discrets i les decisions d'arquitectura. Totes les càrregues descrites són sintètiques. Els ticks són temps virtual i no mesuren la latència del servidor.

La referència de producte d'aquest traspàs és el commit `b8e4e65` de `main`, que integra la cinta animada i el refinament de l'entrada del diorama. Els exemples del motor documentats en aquest dossier provenen de la verificació anterior amb la versió 0.4.0. Abans del lliurament final, cal fixar el commit que s'avaluarà i comprovar que les figures i els resultats corresponen a aquella versió.

## Materials per al traspàs

- Llegiu primer aquest dossier i [el registre de decisions](decisions.md) per preparar l'explicació del motor, l'ordre dels esdeveniments i les fronteres d'arquitectura.
- Consulteu [el workflow](../../IMPLEMENTATION_WORKFLOW.md) per reconstruir les fases, [AGENTS.md](../../AGENTS.md) per recuperar l'abast i [el README](../../README.md) per comprovar les instruccions d'arrencada. El workflow és un pla amb criteris de sortida. L'evidència concreta figura als documents d'arquitectura, al codi i a les proves.
- Porteu el directori `docs/architecture/` complet i els [exemples sintètics](../examples/). Conserveu una referència al repositori de producte al commit indicat. Els enllaços relatius a `apps/` i `packages/` s'han d'obrir allí si només es copien els documents.
- Per explicar la vista actual, consulteu [el diorama de resultats](results-diorama.md). La portada utilitza [una demostració il·lustrativa](home-laboratory.md), mentre que el replay de resultats reconstrueix una traça desada. Les captures versionades del diorama il·lustren etapes anteriors. Genereu captures del commit final si la memòria ha de mostrar l'arc i la cinta actuals.

## Comprovacions de tancament

El traspàs tècnic permet continuar la memòria. Per tancar el producte i el material de lliurament, queda per registrar una verificació del flux públic amb el commit final, repetir l'arrencada des d'un checkout net i comprovar la correspondència entre el codi empaquetat, el desplegament i les figures. El ZIP i el vídeo final tenen els seus criteris al workflow. En revisar el vídeo, comproveu que la narració se sent sencera, tal com indica el retorn de la PAC3.

## Mapa del sistema i de les fonts

| Responsabilitat                        | Implementació                                                                                                                                                                 | Evidència                                                                                                                                                                         |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Formularis, consultes i replay         | [Frontend per funcionalitats](frontend-boundaries.md)                                                                                                                         | [Reconstrucció pura del replay](../../apps/web/src/features/comparisons/replay-state.ts)                                                                                          |
| Validació, orquestració i persistència | [Servei de comparacions](../../apps/api/src/comparisons/comparisons.service.ts)                                                                                               | [Prova HTTP de comparacions](../../apps/api/src/comparisons/comparisons.controller.spec.ts)                                                                                       |
| Temps virtual i transicions            | [Bucle del motor](../../packages/simulation-engine/src/simulation/simulation-engine.ts)                                                                                       | [Proves del motor](../../packages/simulation-engine/src/simulation/simulation-engine.spec.ts)                                                                                     |
| Ordre dels fets futurs                 | [Cua d'esdeveniments](../../packages/simulation-engine/src/events/future-event-queue.ts) i [comparador](../../packages/simulation-engine/src/events/simulation-event.ts)      | [Proves de la cua](../../packages/simulation-engine/src/events/future-event-queue.spec.ts)                                                                                        |
| Selecció i explicació                  | [Contracte de política](../../packages/simulation-engine/src/policies/scheduling-policy.ts) i [motiu](../../packages/simulation-engine/src/policies/selection-reason.ts)      | [Proves de polítiques](../../packages/simulation-engine/src/simulation/scheduling-policies.spec.ts)                                                                               |
| Mètriques                              | [Mètriques d'execució](../../packages/simulation-engine/src/metrics/run-metrics.ts) i [resum estadístic](../../packages/simulation-engine/src/metrics/statistical-summary.ts) | [Proves de mètriques](../../packages/simulation-engine/src/metrics/run-metrics.spec.ts) i [estadística](../../packages/simulation-engine/src/metrics/statistical-summary.spec.ts) |
| Generació reproduïble                  | [Generador](../../packages/simulation-engine/src/generation/workload-generator.ts) i [seqüència aleatòria](../../packages/simulation-engine/src/generation/seeded-random.ts)  | [Proves del generador](../../packages/simulation-engine/src/generation/workload-generator.spec.ts)                                                                                |
| Contractes i límits                    | [Esquemes Zod](../../packages/contracts/src/schemas.ts) i [constants](../../packages/contracts/src/model.ts)                                                                  | Proves de contractes                                                                                                                                                              |

La dependència principal segueix la direcció web → API → motor i persistència. El motor només importa els contractes compartits. La web consumeix dades desades i no executa un segon planificador. La justificació de les fronteres es detalla a [decisions.md](decisions.md).

## Temps virtual i esdeveniments discrets

El motor encua inicialment una arribada per tasca. FutureEventQueue manté ordenats els fets futurs i extreu en un lot tots els que comparteixen el tick mínim. El rellotge salta directament al tick del lot. No hi ha cap espera real que representi la durada d'una tasca.

L'ordre estable compara temps, tipus, seqüència de tasca, identificador i índex de worker quan correspon. En un mateix tick es processen primer les finalitzacions, després les arribades i finalment els despatxos. Quan un worker acaba just quan arriba una tasca, aquesta tasca ja pot ser candidata al despatx d'aquell tick. Els workers lliures s'atenen per índex ascendent.

La transició interna d'una tasca és **scheduled → ready → active → completed**. El motor comprova que una tasca no comenci abans d'arribar, que la política només triï tasques pendents, que un worker finalitzi la tasca que té activa i que l'execució acabi sense tasques ni workers ocupats. Una durada zero pot originar un altre lot de finalitzacions al mateix tick. El bucle el processa abans d'avançar el temps.

La cua és un array ordenat. La inserció troba la posició amb cerca binària, mentre que la inserció i l'extracció poden moure elements de l'array. No s'ha mesurat com una estructura òptima per a volums grans. Els contractes limiten el prototip a 1.000 tasques i 64 workers.

## Polítiques i desempat

SimulationEngine rep una implementació de SchedulingPolicy. El bucle temporal no conté branques específiques de FIFO, prioritat estricta o envelliment. La política selecciona una tasca de les disponibles i descriu el motiu de la tria.

| Política                  | Criteri principal                              | Desempat                  |
| ------------------------- | ---------------------------------------------- | ------------------------- |
| FIFO                      | Arribada més antiga                            | Seqüència i identificador |
| Prioritat estricta        | Prioritat inicial numèricament més alta        | FIFO complet              |
| Prioritat amb envelliment | Prioritat efectiva més alta al tick de decisió | FIFO complet              |

La prioritat efectiva es calcula com **min(9, prioritat inicial + floor((tick actual − tick d'arribada) / interval))**. L'interval ha de ser un enter positiu. Les polítiques són no preemptives. Una tasca que ja ha començat no s'interromp.

Cada despatx de la traça desa la seqüència, el tick, la tasca, el worker, les candidates i el motiu. El motiu indica la regla, el valor de selecció i el desempat si n'hi ha. La seqüència desada comença a zero. La interfície anomena «esdeveniment 6» el registre amb seqüència 5.

## Exemple 1: mateixa càrrega, despatx diferent

Font: [comparison-scenario.json](../examples/comparison-scenario.json). Hi ha un worker i tres tasques.

| Tasca  | Arribada | Durada | Prioritat inicial |
| ------ | -------: | -----: | ----------------: |
| task-a |        0 |      4 |                 9 |
| task-b |        1 |      3 |                 1 |
| task-c |        1 |      1 |                 5 |

Task-a ocupa worker-1 entre els ticks 0 i 4. Task-b i task-c arriben al tick 1 i esperen. Al tick 4 la traça registra la finalització de task-a amb seqüència 4 i un despatx amb seqüència 5. Les candidates són task-b i task-c en totes les execucions.

| Política                | Tasca triada al tick 4 | Motiu registrat                       | Ordre de servei | Espera mitjana | P95 d'espera |
| ----------------------- | ---------------------- | ------------------------------------- | --------------- | -------------: | -----------: |
| FIFO                    | task-b                 | FIFO, valor 1, desempat per seqüència | a → b → c       |        3 ticks |      6 ticks |
| Prioritat estricta      | task-c                 | Prioritat inicial 5                   | a → c → b       |   2,333… ticks |      4 ticks |
| Envelliment, interval 2 | task-c                 | Prioritat efectiva 6                  | a → c → b       |   2,333… ticks |      4 ticks |

En FIFO les dues candidates arriben al mateix tick. Per això es decideix per la seqüència d'entrada. Amb envelliment, al tick 4 task-b té prioritat efectiva 2 i task-c en té 6. En aquest escenari l'envelliment coincideix amb la prioritat estricta. Les tres execucions tenen throughput 0,375 tasques per tick i utilització 1. Les dades s'han obtingut executant runSimulation amb el fixture i el motor 0.4.0. Les captures [FIFO](../demo/diorama-fifo.png) i [prioritat estricta](../demo/diorama-priority.png) il·lustren el despatx.

## Exemple 2: l'espera canvia la tria

Font: [aging-decision-scenario.json](../examples/aging-decision-scenario.json). Task-blocker ocupa l'únic worker entre els ticks 0 i 10. Task-old-low arriba al tick 0 amb prioritat 1. Task-recent-high arriba al tick 9 amb prioritat 3. Al tick 10 la finalització del bloquejador precedeix el despatx. La traça registra les dues tasques pendents com a candidates.

| Política                | Comparació al tick 10      | Tasca triada     | Espera màxima de l'execució |
| ----------------------- | -------------------------- | ---------------- | --------------------------: |
| FIFO                    | Arribades 0 i 9            | task-old-low     |                    10 ticks |
| Prioritat estricta      | Prioritats 1 i 3           | task-recent-high |                    11 ticks |
| Envelliment, interval 2 | Prioritats efectives 6 i 3 | task-old-low     |                    10 ticks |

La tasca antiga obté **min(9, 1 + floor(10/2)) = 6**. La recent obté **3 + floor(1/2) = 3**. La [prova de polítiques](../../packages/simulation-engine/src/simulation/scheduling-policies.spec.ts) comprova l'ordre i el motiu. El cas demostra un canvi de decisió sota una càrrega controlada. No prova que una política sigui universalment millor.

## Generació, mètriques i dades persistides

El generador valida els paràmetres, inicialitza SeededRandom amb una llavor de 32 bits i extreu tipus, arribades, durades i prioritats dels rangs configurats. Després ordena les tasques per arribada i identificador, i els assigna una seqüència estable. La mateixa llavor i els mateixos paràmetres produeixen la mateixa càrrega ordenada. Aquest és un generador pseudoaleatori de càrregues sintètiques, no una mostra de trànsit real.

**Espera = inici del servei − arribada**. **Temps total de la tasca = finalització − arribada**. El tram simulat va de la primera arribada a l'última finalització. **Throughput = tasques completades / tram simulat**. **Utilització = suma dels temps de servei / (workers × tram simulat)**. El P95 és l'observació a la posició **ceil(0,95 × n) − 1** després d'ordenar les mostres. El motor calcula també mitjana, mediana, màxim i grups per prioritat inicial. No arrodoneix els resultats crus. Quan un valor no es pot definir per manca de mostres o per un tram zero, el contracte utilitza null.

La [creació d'una comparació](../../apps/api/src/comparisons/comparisons.service.ts) valida l'entrada, copia l'escenari i executa cada política sobre la mateixa instantània. Prisma crea de manera niada la comparació, les execucions, les mètriques, les traces i els resultats per tasca. [schema.prisma](../../apps/api/prisma/schema.prisma) defineix les taules. La consulta d'una comparació recupera les dades persistides sense tornar a simular.

Les traces poden faltar en comparacions anteriors a la migració que les va afegir. La web conserva els resultats individuals i la línia temporal, i explica per què no pot reproduir els despatxos. Amb traça, [replay-state.ts](../../apps/web/src/features/comparisons/replay-state.ts) reconstrueix cua, workers i tasques acabades fins a l'índex triat. La velocitat de l'animació no participa en el càlcul.

## Comprovacions executades i límits

El 29 de desembre de 2026 han passat **60 proves del motor** i **12 proves de l'API** amb Node 24. Les del motor cobreixen cua d'esdeveniments, polítiques, arribades simultànies, workers múltiples, durada zero, mètriques, generació amb llavor, determinisme i invariants. La prova HTTP crea un escenari, executa dues polítiques sobre una instantània i recupera el resultat. Aquesta prova substitueix Prisma per un doble de prova. **No és una prova actual contra PostgreSQL real**. La comprovació manual anterior amb PostgreSQL figura a [api-and-persistence.md](api-and-persistence.md) i no s'ha repetit en aquesta iteració documental.

Comandes per repetir les proves des de l'arrel amb les dependències instal·lades: **npm run build --workspace @queuescope/contracts**, **npm run build --workspace @queuescope/simulation-engine**, **npm run test --workspace @queuescope/simulation-engine** i **npm run test --workspace @queuescope/api**. Per al primer cas, cal crear una comparació nova i avançar fins al sisè esdeveniment del tick 4. FIFO ha de triar task-b i prioritat estricta task-c, totes dues cap a worker-1.

La reproductibilitat cobreix la càrrega generada amb la mateixa llavor i els resultats de simulació amb la mateixa entrada i configuració. Els identificadors aleatoris de comparació i execució, i els instants administratius, poden diferir entre peticions. El motor és no preemptiu, no modela errors ni reintents i no mesura una cua de producció. Aquests exemples expliquen regles, però no constitueixen una avaluació estadística generalitzable.

## Indicació per a l'agent de la memòria

Cal citar el commit concret, explicar l'algorisme amb paraules pròpies i vincular cada afirmació tècnica amb un fitxer o una prova. Les taules poden servir per construir figures, sempre mantenint valors i unitats. Si canvien el codi, els escenaris o els paràmetres, s'han de tornar a executar les proves i la simulació abans de publicar les xifres. Aquest repositori no conté la memòria final, les diapositives ni el vídeo final.
