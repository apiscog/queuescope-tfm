# Diorama del replay

El bloc «Com decideix la política?» representa cada esdeveniment desat com un canvi en una petita instal·lació. La cinta uneix entrada, cua, desviador, estacions i sortida. Les caixes tenen volum suggerit amb cara superior, cantell i ombra. El desviador i la llum de l'estació destaquen el despatx actiu. Les etiquetes i els controls continuen en HTML.

S'ha triat CSS i HTML en una composició 2.5D. La portada ja utilitza geometria pròpia SVG i CSS, però el replay necessita un nombre variable de tasques i workers. Aquesta tècnica permet adaptar els llocs, conservar els identificadors llegibles i evitar una dependència WebGL. També funciona quan el navegador no disposa d'acceleració gràfica.

La posició funcional prové de `run.events`. La vista reconstrueix entrada, cua, tasques en servei i acabades fins a l'índex actual. Una transició de pantalla mou la caixa entre la posició anterior i la nova. La durada visual no representa els ticks. El worker mostra el progrés calculat a partir dels temps desats de la tasca i del tick actual. En reiniciar o canviar de política es cancel·la el moviment pendent. La pausa deté el moviment i el temporitzador de presentació.

La cua conserva l'ordre d'arribada. Mostra fins a cinc caixes i manté visible com a sisena la següent seleccionada si queda fora d'aquest primer grup. La resta es resumeix amb un comptador. La raó del despatx i les candidatures provenen del mateix esdeveniment. Amb moviment reduït, les posicions canvien sense trajecte i el control manual continua disponible.

El model admet fins a 64 workers. El diorama mostra els tres primers i afegeix el worker de destí del despatx actual o immediatament següent quan és un altre. Els estats dels workers restants es poden consultar en un desplegable de text dins de la mateixa zona. Aquesta síntesi manté la instal·lació llegible sense ocultar el destí de la caixa que es mou.

Per veure una diferència, compara `docs/examples/comparison-scenario.json`. Quan `task-a` acaba al tick 4, FIFO despatxa `task-b` i prioritat estricta despatxa `task-c`. La línia temporal i el diorama utilitzen el mateix esdeveniment actiu. Els resultats agregats continuen sent els de la comparació persistent.

Les captures `docs/demo/diorama-fifo.png` i `docs/demo/diorama-priority.png` mostren el mateix tick 4 i esdeveniment 6 amb la càrrega indicada. `docs/demo/diorama-mobile-scene.png` mostra la zona de cua, el desviador i el worker en una amplada de 390 píxels.

## Iteració 9g · instal·lació connectada

La portada aporta la base en perspectiva, les cintes amb metall mat, els tons verds i el contrast entre les caixes càlides i el terra fosc. El replay utilitza una geometria SVG pròpia com a fons d'una sola instal·lació. Entrada, cua, desviador, estacions i sortida comparteixen aquest enquadrament. Els identificadors, els estats i els controls continuen en HTML per conservar la lectura i l'accés amb teclat.

La solució continua sent 2.5D. El prototip no necessita WebGL ni un bucle de renderització. Les caixes canvien de lloc segons l'esdeveniment desat i una animació de posició les porta a la nova zona. El despatx passa per un punt de sortida lateral i pel desviador, de manera que també es pot seguir una caixa situada darrere d'altres. La càmera és fixa. La durada del moviment és visual i no modifica el tick, la decisió ni les mètriques. En sortir de la pantalla es pausa la reproducció automàtica i el gest dels operaris.

La preferència de moviment reduït elimina els desplaçaments i conserva reproducció, pausa, avanç d'un esdeveniment, reinici i velocitat visual. Les tasques futures s'indiquen com a pendents d'arribar i fora de la cinta. La cua manté l'ordre d'arribada. Si hi ha massa caixes o workers, la síntesi textual conserva el destí del despatx i el recompte. Les comparacions antigues sense traça mantenen la línia temporal i expliquen per què no es pot reconstruir el despatx.

El cas de `docs/examples/comparison-scenario.json` permet comprovar la diferència: al tick 4, FIFO tria `task-b` i prioritat estricta tria `task-c`. Els dos despatxos van a `worker-1`. El motiu de selecció i les candidatures provenen de les traces respectives.

## Iteració 9h · projecció isomètrica i Motion

La instal·lació del reproductor es dibuixa ara com una escena SVG calculada a partir de coordenades de la maqueta. `isometric-replay-layout.ts` projecta entrada, llocs de cua, desviador, estacions i sortida sobre el mateix pla. `IsometricReplay.tsx` dibuixa la plataforma, els carrils, les caixes amb tres cares i les estacions. S'han conservat els materials foscos, les caixes càlides i la càmera obliqua de la portada. Els resums HTML queden sota la maqueta i permeten llegir identificadors complets, estats i recompte encara que la vista estreta només mostri una part del carril.

La posició de cada caixa es deriva de la reconstrucció de `run.events`. La tria de tasca, el worker de destí i el motiu registrat no es calculen de nou al navegador. Motion anima la caixa afectada per l'esdeveniment entre la posició anterior i la següent. En un despatx passa pel desviador. La pausa congela el moviment i el temporitzador del reproductor. El reinici i el canvi de política cancel·len les transicions pendents. El temps virtual i les mètriques persistides no canvien. Amb moviment reduït, les posicions s'actualitzen immediatament.

La maqueta limita les caixes visibles i mostra el worker de destí encara que el seu identificador no sigui un dels tres primers. La resta de workers mantenen el detall textual. En pantalles estretes, la vista enfoca inicialment la cua, el desviador i els workers. La cinta es pot desplaçar lateralment amb el ratolí, el tacte o el teclat per inspeccionar els extrems. L'escena SVG no necessita WebGL ni un bucle de renderització. Motion només es carrega a la ruta de resultats.

En la compilació local d'aquesta iteració, el fitxer JavaScript de la ruta de resultats ocupa 512,25 kB abans de comprimir i 154,45 kB amb gzip. Vite avisa que supera el llindar orientatiu de 500 kB. La mida es pot reduir més endavant separant els gràfics o l'animació en càrregues diferides si la prova de xarxa mostra que cal. Motion és una dependència gratuïta amb llicència MIT.

Les proves de la disposició comproven que, davant de la mateixa càrrega, la trajectòria de FIFO surt de `task-b` i la de prioritat estricta surt de `task-c`, amb el mateix worker de destí. També cobreixen una cua llarga amb la tasca seleccionada fora del primer grup visible. Les proves de la pantalla mantenen l'avanç per esdeveniment, els diversos workers, la pausa i la sincronització amb la línia temporal. La inspecció al navegador s'ha fet amb una comparació local nova de l'escenari `scenario-comparison-001`.
