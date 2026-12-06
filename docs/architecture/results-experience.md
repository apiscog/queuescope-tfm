# Lectura dels resultats

La ruta `/comparisons/:id` mostra una comparació desada en tres parts. «Resum» presenta la taula exacta, «Anàlisi» relaciona els gràfics amb les xifres i «Recorregut» permet seguir cada esdeveniment. Els enllaços de la capçalera porten directament a cada part sense modificar la reproducció.

## D'on surten les dades

La pàgina consulta la comparació persistent per identificador. `scenarioSnapshot` fixa la càrrega que es va comparar. Cada `run` conté política, mètriques, resultat de cada tasca i, per a les comparacions noves, una llista ordenada d'esdeveniments. React no torna a executar el motor ni altera les decisions.

La capçalera assenyala el P95 d'espera més baix i el més alt de les polítiques amb valors definits. Quan empaten, ho diu explícitament. És una observació d'aquest escenari, no una recomanació general. Les taules mostren els nombres desats i només arrodoneixen la presentació. «No definit» distingeix l'absència d'una mesura del valor zero.

Els gràfics conserven els colors de política de la resta de la web. El gràfic d'espera agrupa mitjana, P95 i màxim en ticks i té una taula pròxima amb els valors exactes. El gràfic per prioritat inicial conserva la seva taula amb el recompte de tasques. Els dos gràfics tenen noms de política, eixos, unitats i interacció per teclat o tacte. L'aparició del bloc al desplaçar-se és breu i no afecta els valors ni l'escala.

## Escena i línia temporal

El reproductor llegeix `run.events` en l'ordre desat. Un clic a «Avança un esdeveniment» aplica un registre, encara que el següent tingui el mateix tick. La cua, els workers i les tasques acabades es reconstrueixen a partir de tots els esdeveniments fins a la posició actual. La fitxa conserva l'identificador de tasca entre zones. El text del despatx usa el motiu registrat per la política i mostra les candidatures disponibles. Si hi ha massa tasques a la cua, la propera que sortirà continua visible i la resta es resumeix amb un recompte.

La línia temporal utilitza `run.taskResults` per dibuixar l'espera i el servei de cada tasca. Una marca vertical indica el tick del replay i destaca la tasca de l'esdeveniment actiu. Dos esdeveniments del mateix tick canvien el focus sense moure la marca. Les mètriques i les barres completes continuen descrivint tota l'execució. El selector de política canvia l'escena i la línia temporal juntes i torna a l'estat inicial.

La reproducció automàtica i la velocitat només regulen la presentació. Pausa i reinici no canvien la comparació desada. Amb moviment reduït, els passos manuals i els estats textuals continuen disponibles sense desplaçament de fitxes. Una execució antiga sense `events` mostra un avís i conserva la línia temporal numèrica.

## Comprovar-la

Obre una comparació nova amb el mateix escenari per a FIFO i prioritat estricta. L'exemple guiat de tres tasques és útil: després de T-01, FIFO tria T-02 i prioritat estricta tria T-03. Avança fins als despatxos i contrasta identificador, worker, motiu i temps de la línia temporal. Canvia de política després d'avançar, comprova que torna a l'inici i prova «Reinicia la vista». Revisa els enllaços «Resum», «Anàlisi» i «Recorregut», la taula en una pantalla estreta i la preferència de moviment reduït.

Les proves web cobreixen una cua més llarga que la zona visible, dos workers, esdeveniments que comparteixen tick, pausa, canvi de política, reinici, moviment reduït i una execució antiga sense traça. Les captures de revisió són `docs/demo/results-desktop.png`, `docs/demo/results-mobile.png`, `docs/demo/results-replay-desktop.png` i `docs/demo/results-replay-mobile.png`. Es van obtenir amb una API local de prova que executa el motor sobre una càrrega sintètica, en amplades de 1440 i 390 píxels.
