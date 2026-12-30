# Decisions d'arquitectura del prototip

Aquest registre exposa les decisions que determinen com funciona el producte i quins límits tenen. Complementa [el dossier d'evidències tècniques](technical-evidence-handoff.md). No presenta la complexitat visual com si fos complexitat del planificador.

## Monorepositori i monòlit modular

Les aplicacions web i API, els contractes i el motor comparteixen un repositori i un lockfile. L'API NestJS és l'únic servei backend. Orquestra comparacions petites i síncrones. Això manté la validació, la simulació i la persistència en un flux inspeccionable i evita afegir una cua externa sense un requisit mesurat. El contracte limita tasques i workers. Si en el futur calen execucions més llargues, s'hauria de mesurar abans de canviar el model.

Fonts: [AGENTS.md](../../AGENTS.md), [servei de comparacions](../../apps/api/src/comparisons/comparisons.service.ts) i [esquemes de validació](../../packages/contracts/src/schemas.ts).

## Motor pur i contractes compartits

El motor només depèn dels contractes TypeScript i no importa NestJS, React, Prisma ni HTTP. El temps virtual, els esdeveniments, els workers, les polítiques i les mètriques es poden provar sense servidor ni navegador. Els contractes Zod validen les entrades i els resultats a les fronteres. La web consulta i representa decisions desades, però no executa un segon planificador.

Fonts: [bucle del motor](../../packages/simulation-engine/src/simulation/simulation-engine.ts), [entrada pública del motor](../../packages/simulation-engine/src/index.ts) i [fronteres del frontend](frontend-boundaries.md).

## Cua d'esdeveniments i ordre determinista

Una cua de fets futurs ordenada substitueix els temporitzadors reals. El motor salta al tick rellevant següent, tracta en lot els fets simultanis i registra finalitzacions abans d'arribades i despatxos. L'ordre inclou desempats estables. L'array ordenat simplifica la inspecció i les proves per a càrregues acotades, encara que la inserció i l'extracció puguin desplaçar elements. No s'ha mesurat com a opció òptima per a grans volums.

Fonts: [cua](../../packages/simulation-engine/src/events/future-event-queue.ts), [comparador](../../packages/simulation-engine/src/events/simulation-event.ts) i [proves de la cua](../../packages/simulation-engine/src/events/future-event-queue.spec.ts).

## Polítiques intercanviables i explicació del despatx

La interfície SchedulingPolicy separa la tria de tasca del bucle temporal. FIFO, prioritat estricta i envelliment apliquen regles diferents a les mateixes tasques disponibles. El despatx desa també les candidatures i el motiu retornat per la política. Això fa auditable la decisió i alimenta el replay. L'explicació és un registre de la decisió presa, no una nova decisió de la interfície.

Fonts: [contracte de política](../../packages/simulation-engine/src/policies/scheduling-policy.ts), [motiu de la tria](../../packages/simulation-engine/src/policies/selection-reason.ts) i [proves de polítiques](../../packages/simulation-engine/src/simulation/scheduling-policies.spec.ts).

## Instantània immutable i persistència de la traça

Cada comparació guarda una instantània de l'escenari. Totes les execucions de la comparació utilitzen aquella mateixa entrada i els seus resultats queden associats a la configuració de política i a la versió del motor. Prisma crea la comparació i els registres relacionats de manera niada. Les traces d'esdeveniments s'emmagatzemen per reproduir exactament l'ordre dels despatxos. El camp és opcional per poder llegir comparacions creades abans de la seva introducció. El replay antic queda limitat a les dades individuals que ja existeixen.

Fonts: [servei de comparacions](../../apps/api/src/comparisons/comparisons.service.ts), [model Prisma](../../apps/api/prisma/schema.prisma) i [document de persistència](api-and-persistence.md).

## Presentació del replay

La instal·lació visual utilitza SVG en perspectiva 2.5D, amb controls i resums en HTML. Una funció pura reconstrueix l'estat a partir de la traça guardada. Motion interpola la posició de la caixa, la fase de la cinta i el pols del llum d'entrada amb un únic progrés visual. Aquesta opció conserva les etiquetes llegibles, l'accés amb teclat i el comportament sense WebGL. El motor conserva la responsabilitat sobre els ticks, els despatxos i les mètriques.

Fonts: [reconstrucció del replay](../../apps/web/src/features/comparisons/replay-state.ts), [escena](../../apps/web/src/features/comparisons/DecisionScene.tsx) i [document del diorama](results-diorama.md).
