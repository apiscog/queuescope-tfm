# Portada del laboratori

La portada presenta QueueScope com una taula de classificació en miniatura. El paquet que surt de la cua representa una tasca. Les dues estacions representen workers, és a dir, unitats que poden processar una tasca cadascuna. La peça central és el punt de despatx on una política tria la tasca següent.

## Escena i dades

La demostració és una seqüència il·lustrativa fixa, independent de l'escenari que l'usuari pugui tenir desat. No mostra una execució persistent ni alimenta les mètriques. Utilitza una càrrega sintètica coherent amb les regles del motor:

| Tasca | Arribada | Durada | Prioritat | Situació inicial    |
| ----- | -------: | -----: | --------: | ------------------- |
| T1    |        0 |      4 |         1 | Comença al Worker 1 |
| T2    |        0 |     10 |         1 | Comença al Worker 2 |
| T3    |        1 |      3 |         1 | Espera a la cua     |
| T4    |        2 |      1 |         5 | Espera a la cua     |

Al tick 4, el Worker 1 acaba T1. FIFO tria T3 perquè ha arribat abans. Prioritat estricta tria T4 perquè té una prioritat inicial més alta. En ambdós casos, la tasca que queda pendent passa al Worker 1 en acabar la primera. El Worker 2 continua ocupat amb T2 fins al tick 10. Aquesta càrrega s'ha executat amb el motor del projecte per comprovar les dues decisions.

La seqüència visual mostra arribada, espera, decisió, recorregut fins al worker, processament, despatx de la tasca restant i finalització. Els temps de la reproducció només serveixen per llegir la història a pantalla. No representen la durada real dels ticks.

## Implementació

L'escena està dibuixada amb SVG i els canvis de posició es presenten amb transicions CSS. El titular, les accions, el selector de política i els controls són HTML. No s'ha afegit una biblioteca 3D ni una dependència externa. La imatge inicial ja conté la instal·lació i els paquets.

A la portada, la navegació es col·loca dins del mateix hero amb la marca en blanc. A les altres rutes conserva la capçalera clara. Els enllaços mantenen els mateixos destins.

La reproducció es pot pausar i reiniciar. S'atura quan la portada surt de la pantalla. Amb la preferència de moviment reduït, es mostra una decisió estàtica i el selector continua permetent comparar quina tasca sortiria primer. La pàgina d'ajuda i els escenaris desats mantenen els seus accessos.

## Comprovar-la

Obre `/` en un navegador d'escriptori i en una amplada estreta. Observa que FIFO destaca T3 i prioritat estricta destaca T4. Comprova els botons de pausa i reinici, l'accés a `/scenarios/new`, el salt a `#escenaris` i la navegació amb teclat. Activa la preferència de moviment reduït del sistema per revisar la versió estàtica.

Les captures de revisió són a `docs/demo/home-desktop.png` i `docs/demo/home-mobile.png`. La captura mòbil es va obtenir amb una finestra emulada de 390 píxels.
