# Diorama del replay

El bloc «Com decideix la política?» representa cada esdeveniment desat com un canvi en una petita instal·lació. La cinta uneix entrada, cua, desviador, estacions i sortida. Les caixes tenen volum suggerit amb cara superior, cantell i ombra. El desviador i la llum de l'estació destaquen el despatx actiu. Les etiquetes i els controls continuen en HTML.

El muntatge actual combina SVG, HTML, CSS i Motion. La geometria en perspectiva permet adaptar les posicions a les tasques i els workers visibles. El navegador dibuixa el diorama amb SVG i els resums HTML permeten consultar els identificadors sencers i els estats.

La posició funcional prové de `run.events`. La vista reconstrueix entrada, cua, tasques en servei i acabades fins a l'índex actual. Una transició de pantalla mou la caixa entre la posició anterior i la nova. La durada visual no representa els ticks. El worker mostra el progrés calculat a partir dels temps desats de la tasca i del tick actual. En reiniciar o canviar de política es cancel·la el moviment pendent. La pausa deté el moviment i el temporitzador de presentació.

La cua conserva l'ordre d'arribada. El diorama mostra fins a sis caixes i reserva lloc per a la que acaba d'arribar i la que es despatxarà al pas següent, quan quedin fora del primer grup visible. El resum HTML indica quantes tasques queden fora. El motiu del despatx i les candidatures provenen del mateix esdeveniment. Amb moviment reduït, les posicions canvien de manera immediata i el control manual continua disponible.

El model admet fins a 64 workers. El diorama mostra els tres primers i afegeix el worker de destí del despatx actual o immediatament següent quan és un altre. Els estats dels workers restants es poden consultar en un desplegable de text dins de la mateixa zona. Aquesta síntesi manté la instal·lació llegible sense ocultar el destí de la caixa que es mou.

Per veure una diferència, compara `docs/examples/comparison-scenario.json`. Quan `task-a` acaba al tick 4, FIFO despatxa `task-b` i prioritat estricta despatxa `task-c`. La línia temporal i el diorama utilitzen el mateix esdeveniment actiu. Els resultats agregats continuen sent els de la comparació persistent.

Les captures [FIFO](../demo/diorama-fifo.png), [prioritat estricta](../demo/diorama-priority.png) i [vista mòbil](../demo/diorama-mobile-scene.png) corresponen a la versió anterior a la cinta animada. Per il·lustrar el disseny actual, cal tornar a capturar aquestes vistes des de la versió que es lliuri.

## Iteració 9g · instal·lació connectada

La portada aporta la base en perspectiva, les cintes amb metall mat, els tons verds i el contrast entre les caixes càlides i el terra fosc. El replay utilitza una geometria SVG pròpia com a fons d'una sola instal·lació. Entrada, cua, desviador, estacions i sortida comparteixen aquest enquadrament. Els identificadors, els estats i els controls continuen en HTML per conservar la lectura i l'accés amb teclat.

En aquesta iteració, el fons SVG unificava el recorregut i una animació de posició transportava les caixes per les zones. La càmera fixa i el pas pel desviador es van conservar en la revisió següent.

La preferència de moviment reduït elimina els desplaçaments i conserva reproducció, pausa, avanç d'un esdeveniment, reinici i velocitat visual. Les tasques futures s'indiquen com a pendents d'arribar i fora de la cinta. La cua manté l'ordre d'arribada. Si hi ha massa caixes o workers, la síntesi textual conserva el destí del despatx i el recompte. Les comparacions antigues sense traça mantenen la línia temporal i expliquen per què no es pot reconstruir el despatx.

El cas de `docs/examples/comparison-scenario.json` permet comprovar la diferència: al tick 4, FIFO tria `task-b` i prioritat estricta tria `task-c`. Els dos despatxos van a `worker-1`. El motiu de selecció i les candidatures provenen de les traces respectives.

## Iteració 9h · projecció isomètrica i Motion

La instal·lació del reproductor es dibuixa ara com una escena SVG calculada a partir de coordenades de la maqueta. `isometric-replay-layout.ts` projecta entrada, llocs de cua, desviador, estacions i sortida sobre el mateix pla. `IsometricReplay.tsx` dibuixa la plataforma, els carrils, les caixes amb tres cares i les estacions. S'han conservat els materials foscos, les caixes càlides i la càmera obliqua de la portada. Els resums HTML queden sota la maqueta i permeten llegir identificadors complets, estats i recompte encara que la vista estreta només mostri una part del carril.

La posició de cada caixa es deriva de la reconstrucció de `run.events`. La tria de tasca, el worker de destí i el motiu registrat no es calculen de nou al navegador. Motion anima la caixa afectada per l'esdeveniment entre la posició anterior i la següent. En un despatx passa pel desviador. La pausa congela el moviment i el temporitzador del reproductor. El reinici i el canvi de política cancel·len les transicions pendents. El temps virtual i les mètriques persistides no canvien. Amb moviment reduït, les posicions s'actualitzen immediatament.

La maqueta limita les caixes visibles i mostra el worker de destí encara que el seu identificador no sigui un dels tres primers. La resta de workers mantenen el detall textual. En pantalles estretes, la vista enfoca inicialment la cua, el desviador i els workers. La cinta es pot desplaçar lateralment amb el ratolí, el tacte o el teclat per inspeccionar els extrems. L'escena SVG no necessita WebGL ni un bucle de renderització. Motion només es carrega a la ruta de resultats.

En la compilació local d'aquesta iteració, el fitxer JavaScript de la ruta de resultats ocupa 512,25 kB abans de comprimir i 154,45 kB amb gzip. Vite avisa que supera el llindar orientatiu de 500 kB. La mida es pot reduir més endavant separant els gràfics o l'animació en càrregues diferides si la prova de xarxa mostra que cal. Motion és una dependència gratuïta amb llicència MIT.

Les proves de la disposició comproven que, davant de la mateixa càrrega, la trajectòria de FIFO surt de `task-b` i la de prioritat estricta surt de `task-c`, amb el mateix worker de destí. També cobreixen una cua llarga amb la tasca seleccionada fora del primer grup visible. Les proves de la pantalla mantenen l'avanç per esdeveniment, els diversos workers, la pausa i la sincronització amb la línia temporal. La inspecció al navegador s'ha fet amb una comparació local nova de l'escenari `scenario-comparison-001`.

## Refinament de la cinta i l'entrada

La plataforma té un cantell elevat amb il·luminació perimetral, un conducte entre l'entrada i el desviador, i rampes als dos extrems. L'eix de la rampa d'entrada continua en el de la cinta sota l'arc. Els dos suports de l'arc se situen simètricament respecte d'aquest eix. Els rètols queden al costat de les peces perquè es puguin seguir les caixes i els carrils.

En una arribada, la caixa apareix progressivament mentre baixa fins a la rampa, puja fins a l'arc i activa un pols de llum en travessar-lo. A partir d'aquest punt avança sobre la cinta fins al lloc de cua. Motion utilitza el mateix progrés d'animació per moure la caixa, desplaçar els segments SVG de la cinta i regular la llum. La cinta avança mentre la caixa hi circula i s'atura quan el despatx passa al ramal del worker. En completar-se una tasca, la caixa passa per la rampa de sortida. La pausa, el reinici i el moviment reduït s'apliquen a la presentació. L'ordre dels esdeveniments i les mètriques provenen de l'execució desada.

Fonts del refinament a [la geometria i els trajectes](../../apps/web/src/features/comparisons/isometric-replay-layout.ts), [el renderitzat i l'animació](../../apps/web/src/features/comparisons/IsometricReplay.tsx), [les peces de l'escena](../../apps/web/src/features/comparisons/ReplayScenery.tsx) i [les proves de trajectes](../../apps/web/src/features/comparisons/isometric-replay-layout.spec.ts).
