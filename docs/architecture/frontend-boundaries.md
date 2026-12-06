# Fronteres del frontend

La web és una aplicació React amb rutes a `App.tsx`. `main.tsx` crea el client de TanStack Query i el posa a disposició de les pantalles. Els components comuns de marca, tema i avisos continuen a l'arrel de `src`. Les pantalles i el seu codi proper s'agrupen a `features/home`, `features/scenarios`, `features/comparisons` i `features/help`.

## Recórrer la creació i la comparació

```text
App.tsx → ScenarioForm → scenarios/api.ts → http.ts → API NestJS
        → PolicyPicker → comparisons/api.ts → http.ts → API NestJS
        → /comparisons/:id → ComparisonPage
```

`ScenarioForm` gestiona els camps amb React Hook Form, valida la petició amb el contracte compartit i utilitza mutacions de TanStack Query per previsualitzar i desar. `PolicyPicker` prepara la selecció, valida les polítiques amb el contracte i envia la comparació. React Router obre el resultat retornat. `http.ts` coneix l'URL base, `fetch` i els errors de transport. Els adaptadors de cada funcionalitat coneixen els endpoints i validen les respostes. L'API i el motor executen la càrrega equivalent, decideixen els despatxos i calculen les mètriques. La web no repeteix aquestes regles.

## Recórrer una comparació desada

```text
App.tsx → ComparisonPage → comparisons/api.ts → http.ts → API NestJS
                         → TaskTimeline → DecisionScene → replay-state.ts
```

`ComparisonPage` consulta la comparació amb TanStack Query. `TaskTimeline` selecciona la política i conserva l'índex de l'esdeveniment actiu per coordinar cursor i tasca destacada. `DecisionScene` controla reproducció, pausa, velocitat i animació. `replay-state.ts` reconstrueix de forma pura la cua, els workers i les tasques acabades a partir dels esdeveniments guardats. Només depèn del tipus `ReplayEvent` dels contractes. Els components poden ordenar i formatar per presentar les dades, però no canvien els valors persistits.

## Decisió i límits

Abans, `api.ts` barrejava operacions de dos recorreguts i la reconstrucció d'esdeveniments vivia dins del component visual. Ara els endpoints i l'esquema de resposta són propers a la funcionalitat consumidora. El transport continua compartit perquè totes les peticions utilitzen la mateixa URL i els mateixos missatges de xarxa. No s'ha afegit un port ni un cas d'ús separat: en aquests recorreguts els hooks connecten directament UI i adaptadors sense una orquestració addicional que ho justifiqui.

El límit pendent d'una refactorització més gran és `App.tsx`, que encara conté el llistat i el detall d'escenaris a més de definir les rutes. Separar aquestes dues pantalles seria útil quan creixin. No cal modificar contractes públics ni l'API per a aquesta reorganització.
