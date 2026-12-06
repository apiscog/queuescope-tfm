# Diorama del replay

El bloc «Com decideix la política?» representa cada esdeveniment desat com un canvi en una petita instal·lació. La cinta uneix entrada, cua, desviador, estacions i sortida. Les caixes tenen volum suggerit amb cara superior, cantell i ombra. El desviador i la llum de l'estació destaquen el despatx actiu. Les etiquetes i els controls continuen en HTML.

S'ha triat CSS i HTML en una composició 2.5D. La portada ja utilitza geometria pròpia SVG i CSS, però el replay necessita un nombre variable de tasques i workers. Aquesta tècnica permet adaptar els llocs, conservar els identificadors llegibles i evitar una dependència WebGL. També funciona quan el navegador no disposa d'acceleració gràfica.

La posició funcional prové de `run.events`. La vista reconstrueix entrada, cua, tasques en servei i acabades fins a l'índex actual. Una transició de pantalla mou la caixa entre la posició anterior i la nova. La durada visual no representa els ticks. El worker mostra el progrés calculat a partir dels temps desats de la tasca i del tick actual. En reiniciar o canviar de política es cancel·la el moviment pendent. La pausa deté el moviment i el temporitzador de presentació.

La cua conserva l'ordre d'arribada. Mostra fins a cinc caixes i manté visible com a sisena la següent seleccionada si queda fora d'aquest primer grup. La resta es resumeix amb un comptador. La raó del despatx i les candidatures provenen del mateix esdeveniment. Amb moviment reduït, les posicions canvien sense trajecte i el control manual continua disponible.

El model admet fins a 64 workers. El diorama mostra els tres primers i afegeix el worker de destí del despatx actual o immediatament següent quan és un altre. Els estats dels workers restants es poden consultar en un desplegable de text dins de la mateixa zona. Aquesta síntesi manté la instal·lació llegible sense ocultar el destí de la caixa que es mou.

Per veure una diferència, compara `docs/examples/comparison-scenario.json`. Quan `task-a` acaba al tick 4, FIFO despatxa `task-b` i prioritat estricta despatxa `task-c`. La línia temporal i el diorama utilitzen el mateix esdeveniment actiu. Els resultats agregats continuen sent els de la comparació persistent.

Les captures `docs/demo/diorama-fifo.png` i `docs/demo/diorama-priority.png` mostren el mateix tick 4 i esdeveniment 6 amb la càrrega indicada. `docs/demo/diorama-mobile-scene.png` mostra la zona de cua, el desviador i el worker en una amplada de 390 píxels.
