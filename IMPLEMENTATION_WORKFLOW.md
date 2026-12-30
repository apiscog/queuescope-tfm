# Workflow de implementación de la PAC3

## 1. Objetivo de este documento

Este workflow organiza el desarrollo del prototipo por fases verificables. Su
finalidad es impedir que las funcionalidades opcionales desplacen el flujo
principal que debe mostrarse en la entrega.

La regla de trabajo es sencilla: no se inicia una funcionalidad opcional hasta
que la fase actual cumple sus criterios de salida.

## 2. Resultado mínimo que debemos alcanzar

Al finalizar la PAC3, una persona debe poder:

1. iniciar el proyecto desde un repositorio limpio
2. crear o seleccionar un escenario sintético
3. configurar tareas y workers
4. elegir varias políticas
5. ejecutar cada política con la misma carga
6. consultar los resultados persistidos
7. comparar métricas en una interfaz web

El flujo mínimo debe funcionar con FIFO y prioridad estricta. La prioridad con
envejecimiento forma parte del objetivo previsto y se implementará después de
estabilizar las dos primeras políticas.

## 3. Decisiones iniciales que no deben reabrirse sin motivo

- Lenguaje principal: TypeScript estricto sobre Node.js 24 LTS.
- Workspace: npm workspaces con un único `package-lock.json`.
- Backend: NestJS, API REST y documentación OpenAPI/Swagger.
- Frontend: React, TypeScript y Vite.
- Interfaz: Material UI, React Hook Form y Zod.
- Datos remotos del frontend: TanStack Query.
- Gráficos: Recharts, limitado a visualizaciones justificadas.
- Persistencia: PostgreSQL mediante Prisma y migraciones.
- Entorno local: Docker Compose.
- Arquitectura: monolito modular en un monorepo pequeño.
- Motor: módulo propio de TypeScript con reloj virtual.
- Ejecución inicial: tareas no preemptivas.
- Datos: exclusivamente sintéticos.
- Comparación: la misma carga inmutable para todas las políticas.
- BullMQ, RabbitMQ y n8n: fuera del núcleo del prototipo.
- Frontend desplegado en Vercel Hobby.
- API desplegada como Web Service gratuito de Render en Frankfurt.
- PostgreSQL administrado en Neon Free, preferentemente en región europea.
- Integración continua mediante GitHub Actions.
- Sin Next.js, Redux, autenticación ni dominio de pago en el alcance inicial.

Si una decisión cambia, debe registrarse en `docs/architecture/decisions.md` con
la razón, las alternativas consideradas y su impacto en el calendario.

## 4. Orden de implementación

### Fase 0. Inicialización del repositorio

Objetivo: disponer de una base reproducible antes de desarrollar funcionalidad.

Tareas:

- Crear el repositorio Git.
- Copiar `AGENTS.md` e `IMPLEMENTATION_WORKFLOW.md` en la raíz.
- Configurar el workspace y el gestor de paquetes.
- Fijar Node.js 24 LTS mediante `.nvmrc`, `.node-version` y `engines`.
- Crear `apps/api`, `apps/web`, `packages/simulation-engine` y
  `packages/contracts`.
- Activar TypeScript estricto, formateador y linter.
- Configurar scripts raíz para desarrollo, build, lint, typecheck y test.
- Preparar `.gitignore`, `.env.example` y un README inicial.
- Definir sin secretos `VITE_API_URL`, `DATABASE_URL`, `DIRECT_URL`,
  `CORS_ORIGIN`, `PORT`, `MAX_SCENARIO_TASKS` y `NODE_ENV` en los ejemplos.
- Crear Docker Compose con PostgreSQL, aunque la integración se complete en una
  fase posterior.
- Crear un workflow de GitHub Actions para lint, typecheck, test y build.
- Verificar que no se versionan secretos ni directorios de dependencias.

Criterios de salida:

- La instalación de dependencias funciona desde la raíz.
- Todos los paquetes compilan aunque todavía estén vacíos.
- Los comandos de lint, typecheck y test terminan correctamente.
- El README explica cómo preparar el entorno.
- GitHub Actions ejecuta los mismos comandos de calidad que el entorno local.

No hacer todavía:

- Diseñar todas las pantallas.
- Crear una arquitectura de microservicios.
- Añadir Redis o un sistema de colas.

### Fase 1. Modelo de dominio y contratos

Objetivo: fijar un vocabulario compartido antes de implementar algoritmos.

Tareas:

- Definir `TaskDefinition`, `Scenario`, `WorkerConfig`, `PolicyId`, `RunInput`,
  `TaskResult`, `RunResult` y `ComparisonResult`.
- Definir unidades de tiempo virtual y rangos válidos.
- Acordar si una prioridad numérica mayor significa mayor urgencia.
- Definir el desempate estable para llegadas y prioridades iguales.
- Especificar formalmente espera, turnaround, throughput y utilización.
- Documentar la primera fórmula de envejecimiento, sin implementarla aún si
  retrasa el flujo básico.
- Crear ejemplos JSON pequeños y comprensibles.

Criterios de salida:

- Los tipos compilan con TypeScript estricto.
- Hay un escenario manual cuyo resultado se puede calcular en papel.
- Las unidades y reglas de desempate están documentadas.
- Ningún tipo del motor depende de NestJS, React o PostgreSQL.

### Fase 2. Primer motor vertical con FIFO

Objetivo: ejecutar un escenario completo mediante tiempo virtual.

Tareas:

- Implementar el estado de tareas pendientes, activas y completadas.
- Implementar workers limitados y ejecución no preemptiva.
- Implementar la cola de eventos futuros.
- Avanzar directamente al siguiente evento relevante.
- Implementar la política FIFO mediante una interfaz de política.
- Producir resultados por tarea con llegada, inicio, finalización y worker.
- Comprobar invariantes durante las pruebas.

Casos de prueba obligatorios:

- escenario vacío
- una tarea y un worker
- varias tareas con llegada simultánea
- más tareas que workers
- trabajadores ociosos antes de una llegada futura
- desempates reproducibles
- ninguna tarea empieza antes de llegar
- un worker nunca ejecuta dos tareas a la vez

Criterios de salida:

- FIFO produce resultados correctos en ejemplos calculados manualmente.
- Dos ejecuciones idénticas producen exactamente el mismo resultado.
- El motor no usa temporizadores ni tiempo real.
- El paquete del motor tiene pruebas unitarias independientes.

### Fase 3. Políticas intercambiables

Objetivo: demostrar que el motor compara estrategias sin duplicar su lógica.

Tareas:

- Extraer o consolidar el contrato común de selección.
- Implementar prioridad estricta.
- Mantener FIFO como desempate entre tareas con la misma prioridad.
- Ejecutar FIFO y prioridad sobre copias equivalentes del mismo escenario.
- Implementar prioridad con envejecimiento.
- Hacer configurable el parámetro mínimo de envejecimiento si aporta valor.
- Registrar la política y sus parámetros en cada resultado.

Casos de prueba obligatorios:

- una tarea urgente adelanta a otra pendiente de menor prioridad
- una tarea ya iniciada no se interrumpe
- prioridades iguales conservan el desempate definido
- el envejecimiento cambia una decisión en un ejemplo controlado
- una configuración de envejecimiento inválida se rechaza

Criterios de salida:

- Añadir una política no exige modificar el bucle central del motor.
- Las políticas reciben una entrada equivalente.
- Los resultados no afirman que una política sea universalmente superior.

Si la fase se retrasa:

- Estabilizar FIFO y prioridad estricta de extremo a extremo.
- Mantener envejecimiento como siguiente tarea prioritaria, no añadir otras
  políticas.

### Fase 4. Generador sintético acotado y métricas

Objetivo: crear cargas reproducibles y resultados interpretables.

Tareas del generador:

- Admitir creación manual o escenario predefinido.
- Generar una cantidad limitada de tareas.
- Configurar rangos simples de llegada, duración, tipo y prioridad.
- Usar un generador pseudoaleatorio con semilla.
- Validar máximos para proteger el prototipo.
- Permitir previsualizar la carga antes de ejecutarla.

Tareas de métricas:

- Calcular espera y turnaround por tarea.
- Calcular media, mediana, p95 y máximo de espera.
- Calcular tareas completadas, throughput y utilización.
- Agrupar resultados por prioridad inicial.
- Mantener valores sin redondear en el dominio.
- Definir comportamiento para escenarios vacíos y tiempos totales nulos.

Criterios de salida:

- Mismos parámetros y semilla generan la misma carga ordenada.
- Las métricas coinciden con ejemplos manuales.
- El motor devuelve datos suficientes para explicar cada agregado.
- No se han añadido distribuciones avanzadas innecesarias.

### Fase 5. API y PostgreSQL

Objetivo: exponer el flujo del producto y conservar resultados.

Tareas:

- Configurar NestJS por módulos funcionales.
- Elegir y configurar una única herramienta de persistencia.
- Usar Prisma como ORM y generador de migraciones.
- Crear migraciones reproducibles.
- Implementar validación de DTO en los límites HTTP.
- Crear endpoints para escenarios.
- Crear un endpoint para lanzar una comparación.
- Ejecutar internamente una vez por política con la misma instantánea.
- Persistir comparación, runs, parámetros, métricas y resultados necesarios.
- Crear endpoints de consulta para la interfaz.
- Exponer `/health` y Swagger en `/docs`.
- Traducir errores internos a respuestas HTTP claras.

Modelo mínimo sugerido:

- `scenarios`
- `scenario_tasks`
- `comparisons`
- `runs`
- `run_task_results`
- `run_metrics` o métricas estructuradas en `runs`, según el diseño final

No normalizar prematuramente cada valor si complica el prototipo sin mejorar
las consultas necesarias.

Preparar la configuración para dos conexiones en Neon:

- `DATABASE_URL` agrupada para el cliente Prisma en ejecución.
- `DIRECT_URL` directa para las migraciones.

Guardar una instantánea inmutable del escenario en cada comparación. Las
ediciones posteriores del escenario no deben alterar resultados históricos.

Criterios de salida:

- Las migraciones preparan una base vacía.
- Existe una prueba de integración que crea un escenario, ejecuta una
  comparación y recupera los resultados.
- La API impide comparar cargas distintas por accidente.
- Reiniciar la API no elimina los resultados persistidos.
- Las migraciones se aplican desde cero en PostgreSQL local y la configuración
  distingue la conexión de ejecución de la conexión directa para migraciones.
  La aplicación real en Neon se verifica en la fase 9, junto al despliegue.

### Fase 6. Primera interfaz web funcional

Objetivo: completar el primer flujo de extremo a extremo sin gráficos.

Tareas:

- Crear una navegación mínima.
- Configurar React Router con `/`, `/scenarios/new`, `/scenarios/:id` y
  `/comparisons/:id`.
- Configurar Material UI para componentes y estructura visual.
- Configurar TanStack Query para llamadas, carga y errores de la API.
- Configurar React Hook Form y Zod para los formularios.
- Implementar lista o selección de escenarios.
- Implementar formulario de escenario con validación.
- Permitir usar generación sintética o un ejemplo predefinido.
- Mostrar una previsualización de tareas.
- Permitir seleccionar políticas.
- Lanzar la comparación y gestionar carga y errores.
- Mostrar una tabla de resultados agregados.

Criterios de salida:

- Una persona puede completar el flujo sin usar curl ni abrir la base de datos.
- Los formularios tienen etiquetas, mensajes de error y acceso por teclado.
- La tabla muestra unidades y nombres comprensibles.
- La interfaz funciona tras levantar el entorno con los comandos documentados.
- La URL de la API procede de `VITE_API_URL` y no está codificada en el código.

Este es el primer gran hito de la PAC3. Si se alcanza, debe crearse una etiqueta
o versión interna estable antes de continuar.

### Fase 7. Visualización comparativa

Objetivo: ayudar a interpretar resultados sin convertir la interfaz en un
dashboard genérico.

Orden recomendado:

1. mejorar la tabla comparativa
2. añadir un gráfico de tiempos de espera por política
3. añadir un gráfico por prioridad si aporta información diferente
4. valorar una representación de utilización o evolución de cola solo si los
   datos y el espacio lo justifican

Tareas:

- Seleccionar una biblioteca gráfica compatible con React.
- Mostrar títulos, leyendas, unidades y texto alternativo o resumen tabular.
- Mantener colores consistentes por política.
- No depender únicamente del color.
- Explicar que los resultados pertenecen al escenario simulado.
- Evitar rankings automáticos de «mejor política» sin un criterio declarado.

Criterios de salida:

- Cada gráfico responde a una pregunta concreta.
- La tabla sigue permitiendo consultar valores exactos.
- No hay gráficos decorativos ni métricas redundantes.
- El flujo continúa siendo demostrable en pocos minutos.

### Fase 8. Identidad visual y experiencia de simulación

Objetivo: dar a QueueScope una identidad propia y hacer que el funcionamiento
de una cola de tareas se entienda visualmente, sin perder claridad académica ni
alterar los resultados de la simulación.

Dirección visual acordada:

- Inspirarse en la claridad editorial, la retícula, los diagramas lineales y
  las transiciones paso a paso de `designed-to-scale.vercel.app`, sin copiar su
  composición, ilustraciones, marca ni recursos.
- Presentar QueueScope como un laboratorio de decisiones sobre tareas y
  workers. Usar una base clara de tonos cálidos, texto oscuro, superficies
  definidas y un acento reconocible para acciones principales.
- Conservar los colores actuales de las políticas en tablas y gráficos:
  azul para FIFO, naranja para prioridad estricta y violeta para envejecimiento.
  Añadir nombres y etiquetas para no depender solo del color.
- Combinar una tipografía legible para texto y una de estilo monoespaciado para
  identificadores, ticks y valores. Definir escala, espaciado, bordes, radios,
  sombras y estados dentro del tema de Material UI.
- Diseñar un logotipo SVG original: varias cajas alineadas que avanzan hacia
  un worker o punto de servicio. Preparar versiones horizontal, compacta e
  icono. Debe reconocerse a tamaño pequeño y funcionar sin movimiento.

Propuesta visual inicial para validar antes de programar:

- Fondo marfil cálido, tarjetas claras y tinta grafito. Reservar un verde
  suave para la acción principal y los estados de avance. Mantener el azul,
  naranja y violeta de las políticas solo para identificarlas y compararlas.
- Usar una retícula discreta y trazos SVG para sugerir flujo y profundidad.
  Las cajas pueden tener una perspectiva isométrica ligera, sin convertir la
  interfaz en una escena física. Priorizar espacio, jerarquía y contraste.
- `/`: cabecera con marca y navegación real, introducción breve con un
  diagrama de cola, acción clara de crear escenario y tarjetas de escenarios
  con tareas, workers y origen legibles.
- `/scenarios/new`: formulario y previsualización en dos columnas en escritorio
  y una columna en móvil. Mostrar primero las decisiones principales y dejar
  los rangos avanzados claramente agrupados, sin ocultar su valor.
- `/scenarios/:id`: resumen visual de la carga, tabla de tareas y tarjetas de
  políticas con estados de selección claros antes de ejecutar.
- `/comparisons/:id`: resumen de métricas, gráficos existentes, tablas exactas
  y un panel explicativo del recorrido de tareas. Mantener una anotación que
  explique un compromiso observado solo para ese escenario.

Esquema conceptual de la escena:

```text
cajas que llegan → cola pendiente → workers disponibles → tareas completadas
      tick de llegada       orden elegido       inicio y fin virtual
```

Trabajo por bloques con revisión manual del usuario entre bloques:

1. Definir una guía visual breve y bocetos de las cuatro rutas actuales en
   escritorio y móvil. Revisar jerarquía, navegación y lenguaje de los botones.
2. Crear el sistema visual compartido: tema Material UI, logotipo SVG,
   cabecera y navegación coherentes, tarjetas, botones, campos, tablas y
   mensajes de carga, vacío y error.
3. Rediseñar el recorrido completo para que el escenario, la configuración,
   la comparación y el resultado se perciban como pasos de un mismo proceso.
   Evitar enlaces a pantallas que no existen.
4. Preparar una escena explicativa de la cola con SVG y CSS: cajas para tareas,
   carriles para workers y una línea de tiempo virtual. Usar solo datos del
   escenario y de los resultados persistidos. Evaluar una reproducción
   controlada con iniciar, pausar y avanzar un evento si ayuda a explicar por
   qué cambia el orden entre políticas.
5. Añadir microinteracciones breves y con propósito para selección, cambio de
   estado y navegación. Respetar `prefers-reduced-motion` y ofrecer siempre
   una lectura estática equivalente.
6. Comprobar tamaños de pantalla pequeños y grandes, teclado, foco visible,
   contraste, etiquetas, tiempos de carga y legibilidad de las tablas y los
   gráficos. Repetir la prueba manual completa con `APScenario01`.

Decisión técnica antes de añadir motores visuales:

- El motor de planificación sigue siendo TypeScript puro y no se modifica
  para producir animaciones. Una reproducción visual debe leer los tiempos de
  llegada, inicio y fin ya calculados, sin volver a decidir qué tarea ejecutar.
- SVG y CSS son la primera opción para cajas, diagramas y movimiento 2D. Solo
  evaluar Matter.js, React Three Fiber o PlayCanvas React con un prototipo
  medible si aportan una explicación que no se logra con el modelo 2D. La
  gravedad y las colisiones no forman parte del modelo de colas.
- Mantener un presupuesto de rendimiento: cargar la escena solo donde se usa,
  medir el peso añadido y evitar que el rediseño dificulte el despliegue gratis.

Criterios de salida:

- Existe una identidad visual coherente en las cuatro rutas, con logotipo
  original, navegación clara y componentes consistentes en escritorio y móvil.
- El usuario puede distinguir visualmente las etapas del recorrido y completar
  el flujo sin instrucciones externas.
- Toda representación de tareas, workers y tiempo coincide con los datos
  persistidos. Las tablas siguen mostrando los valores exactos.
- El movimiento se puede pausar o reducir, no es necesario para entender la
  información y no se confunde con el tiempo de ejecución real.
- El usuario ha validado manualmente cada bloque visual y el recorrido final.
- Formato, lint, tipos, pruebas y compilación siguen pasando. El tamaño de
  descarga y las limitaciones visuales quedan documentados.

### Fase 9. Despliegue gratuito, endurecimiento y calidad

Objetivo: convertir el prototipo integrado en una entrega estable.

Tareas:

- Crear un proyecto de Neon y elegir una región europea próxima a Frankfurt.
- Aplicar las migraciones de producción con la conexión directa.
- Configurar el Web Service de Render para `apps/api` en Frankfurt.
- Configurar en Render los secretos del backend y el origen CORS de producción.
- Ejecutar la migración idempotente antes de iniciar la API desplegada.
- Desplegar `apps/web` en Vercel desde el mismo monorepo.
- Configurar `VITE_API_URL` con el dominio público de Render.
- Configurar CORS para el dominio final de Vercel y el origen local.
- Verificar `/health`, `/docs` y el flujo completo sobre servicios desplegados.
- Añadir un estado de carga comprensible para el arranque en frío de Render.
- Ejecutar todos los linters, typechecks y tests.
- Añadir pruebas para errores descubiertos durante integración.
- Probar límites de formularios y escenarios.
- Revisar determinismo y aislamiento entre políticas.
- Revisar consultas, migraciones y reinicio del entorno.
- Comprobar estados de carga, ausencia de datos y errores.
- Revisar accesibilidad básica.
- Revisar que no existan secretos o datos personales.
- Medir de forma sencilla el tamaño de carga que admite el prototipo.
- Registrar limitaciones conocidas sin ocultarlas.
- Ensayar la reactivación después de que Render y Neon hayan estado inactivos.

Criterios de salida:

- El pipeline local de calidad termina correctamente.
- No existen errores conocidos que impidan el flujo de demostración.
- Un segundo arranque desde cero funciona siguiendo el README.
- Las limitaciones están documentadas.
- Frontend, API y base de datos funcionan conjuntamente con los planes gratuitos.
- No aparece ningún secreto en Git, Vercel ni el bundle servido al navegador.
- El arranque en frío no se confunde con una métrica del motor.

### Bloque complementario 9b. Experiencia guiada y glosario

Objetivo: permitir que una persona sin conocimientos previos entienda qué ha configurado, qué decide cada política y cómo leer una comparación.

Tareas:

- Añadir una guía pública con preguntas frecuentes y definiciones de los términos que aparecen en la interfaz.
- Explicar los campos del escenario y las políticas junto a los controles donde se usan.
- Ofrecer un ejemplo pequeño que se pueda guardar y comparar con FIFO y prioridad estricta.
- Explicar en resultados una espera individual mediante tiempos reales de la ejecución y definir las métricas principales.
- Probar la navegación, el ejemplo y las explicaciones sin cambiar el motor ni la API.

Criterios de salida:

- Una persona puede acceder a la ayuda desde cualquier pantalla y completar el ejemplo desde el inicio.
- El ejemplo presenta un orden de despacho diferente para FIFO y prioridad estricta.
- Las explicaciones de resultados se derivan de datos persistidos y no atribuyen superioridad universal a ninguna política.
- Formato, lint, tipos, pruebas y compilación pasan. El usuario verifica manualmente el recorrido antes de integrar la rama.

### Bloque complementario 9c. Portada como demostración visual

Objetivo: hacer comprensible el recorrido de una tarea desde la primera pantalla sin perder el acceso a la creación y a los escenarios guardados.

Tareas:

- Integrar un hero propio con una instalación de entrada, cola, despacho, workers y salida.
- Mostrar una carga fija coherente con el motor y comparar visualmente FIFO con prioridad estricta.
- Mantener titular y acciones como HTML accesible, con pausa, reinicio y alternativa para movimiento reducido.
- Revisar encuadres de escritorio y móvil, navegación, compilación y pruebas.
- Documentar qué representa la escena y qué no es una medición de rendimiento.

Criterios de salida:

- El usuario identifica la cola, la tarea elegida y el worker de destino en ambos tamaños.
- Las decisiones de la demostración coinciden con la ejecución del motor para la carga documentada.
- La escena se puede pausar y ofrece una lectura estática útil.
- El acceso a los escenarios guardados y las acciones principales funciona.
- Formato, lint, tipos, pruebas y compilación pasan. El usuario revisa manualmente la portada antes de integrar la rama.

### Bloc complementari 9d. Lectura editorial dels resultats

Objectiu: fer que una comparació desada es pugui llegir de pressa i seguir tasca a tasca sense perdre els valors exactes.

Tasques:

- Organitzar `/comparisons/:id` en «Resum», «Anàlisi» i «Recorregut», amb enllaços directes.
- Presentar una observació calculada de les dades del cas i distingir explícitament els empats.
- Agrupar els gràfics amb les taules numèriques, els noms de política i les unitats de temps virtual.
- Coordinar la política i l'esdeveniment seleccionats entre l'escena i la línia temporal.
- Fer visibles els estats de cua, workers i tasques acabades, també amb moviment reduït i en execucions antigues sense traça.
- Comprovar una decisió diferent entre polítiques, els esdeveniments d'un mateix tick, el canvi de política, el reinici i la lectura en mòbil.

Criteris de sortida:

- El resum continua mostrant les mètriques persistides sense recalcular-les al navegador.
- Cada pas del reproductor aplica un sol esdeveniment guardat i el cursor temporal segueix aquest mateix pas.
- La navegació per seccions funciona amb teclat i no controla el rellotge de la simulació.
- Les comparacions antigues conserven la línia temporal i expliquen la manca de traça.
- Format, lint, tipus, proves i compilació passen. L'usuari revisa la pantalla abans d'integrar la branca.

### Bloc complementari 9e. Diorama del reproductor de resultats

Objectiu: fer visible la decisió de despatx en una instal·lació contínua sense alterar la traça desada.

Tasques:

- Recuperar els materials i la perspectiva suggerida de la portada amb cinta, caixes, desviador i estacions.
- Mantenir els identificadors i estats com a HTML llegible sobre una maqueta 2.5D amb CSS.
- Moure cada caixa segons l'esdeveniment guardat i cancel·lar o pausar transicions pendents quan es controla el replay.
- Mantenir el motiu registrat, el cursor temporal, el resum de cues llargues i els controls accessibles.
- Revisar escriptori, mòbil, moviment reduït i les diferències de política amb una càrrega sintètica.

Criteris de sortida:

- L'escena fa recognoscible el trajecte de la cua al worker sense duplicar tasques.
- El worker de destinació mostra l'ID, l'estat i el progrés derivat del temps virtual.
- La línia temporal segueix el mateix esdeveniment i les mètriques persistides no canvien.
- Format, lint, tipus, proves i compilació passen. L'usuari revisa manualment el diorama.

### Bloc complementari 9f. Fronteres del frontend

Objectiu: fer explícita la direcció de dependències entre la UI, les dades remotes i la reconstrucció del replay.

Tasques:

- Seguir els recorreguts de creació de comparacions i consulta d'execucions des de les rutes reals.
- Agrupar pantalles, adaptadors i lògica propera per funcionalitat.
- Deixar el transport HTTP compartit i les validacions de resposta al costat dels endpoints consumits.
- Extreure la reconstrucció pura dels esdeveniments de la vista animada.
- Mantenir rutes, textos, estats de consulta i resultats persistits.

Criteris de sortida:

- El mòdul pur del replay es pot provar sense React ni navegador.
- Les proves web, el lint, els tipus i la compilació passen.
- Els dos recorreguts i els límits pendents queden documentats.

### Bloc complementari 9g. Instal·lació connectada del replay

Objectiu: convertir el diorama de resultats en una instal·lació contínua amb una decisió de despatx fàcil de seguir, sense alterar la traça desada.

Tasques:

- Recuperar de la portada la perspectiva, els materials i els colors de la cinta i les caixes.
- Situar entrada, cua, desviador, workers i sortida en un sol enquadrament.
- Fer visible la caixa triada, el motiu registrat i el worker de destí durant el despatx.
- Mantenir l'ordre d'arribada de la cua i els estats de les tasques sense duplicats.
- Conservar controls, línia temporal, moviment reduït i informació de comparacions antigues.
- Comprovar escriptori, mòbil i una càrrega on FIFO i prioritat estricta triïn tasques diferents.

Criteris de sortida:

- Cada canvi visual segueix un esdeveniment desat i la línia temporal marca el mateix pas.
- La caixa triada és visible encara que la cua sigui llarga i el worker de destí es pot identificar.
- Pausa, avanç, reinici i canvi de política mantenen una vista coherent.
- Format, lint, tipus, proves i compilació passen. L'usuari revisa manualment el resultat.

### Bloc complementari 9h. Escena isomètrica del replay

Objectiu: fer que el recorregut d'una tasca es pugui seguir dins d'una mateixa maqueta sense modificar les decisions del motor.

Tasques:

- Projectar les posicions d'entrada, cua, desviador, workers i sortida en un SVG isomètric.
- Animar amb Motion la caixa afectada per cada esdeveniment desat i mantenir els identificadors i estats en HTML.
- Conservar la pausa, l'avanç d'un esdeveniment, el reinici, el canvi de política i el moviment reduït.
- Comprovar una decisió diferent entre FIFO i prioritat estricta, una cua llarga, diversos workers i l'enquadrament mòbil.
- Integrar rampa, arc i cinta sobre el mateix eix. Coordinar l'arribada de la caixa, el pols de l'arc i el moviment de la cinta.

Criteris de sortida:

- La caixa seleccionada recorre el desviador fins al worker registrat, sense duplicats.
- El motiu, el tick i la línia temporal continuen vinculats al mateix esdeveniment.
- La pausa conserva la posició de la caixa, la fase de la cinta i la llum d'entrada. Amb moviment reduït, l'estat canvia de manera immediata.
- La instal·lació i els resums textuals són llegibles en escriptori i mòbil.
- Format, lint, tipus, proves i compilació passen. L'usuari revisa manualment el resultat abans d'integrar la branca.

### Fase 10. Documentación y material de entrega

Objetivo: asegurar que el producto pueda evaluarse y reproducirse.

Documentos mínimos:

- README con requisitos y puesta en marcha.
- `.env.example` sin secretos.
- descripción breve de arquitectura.
- instrucciones de despliegue para Vercel, Render y Neon.
- variables de entorno documentadas sin valores secretos.
- decisiones importantes y limitaciones.
- manual de usuario con el flujo principal.
- instrucciones para ejecutar pruebas.
- listado de tecnologías y licencias relevantes.
- guion de demostración.

Material para el ZIP:

- código fuente
- lockfile
- migraciones
- pruebas
- Docker Compose y configuración necesaria
- documentación
- recursos gráficos necesarios
- ejemplos sintéticos

Excluir del ZIP:

- `node_modules`
- builds y cachés regenerables
- volúmenes locales de PostgreSQL
- secretos y archivos `.env` reales
- logs y archivos temporales
- grabaciones descartadas

Criterios de salida:

- El ZIP se descomprime en una ruta nueva y el proyecto puede iniciarse.
- La documentación coincide con los comandos y pantallas reales.
- Todos los materiales necesarios están incluidos.
- La versión desplegada coincide con el commit utilizado para generar el ZIP.

### Fase 11. Vídeo demostrativo de 2 a 5 minutos

Objetivo: mostrar el valor y el funcionamiento real del producto de forma
directa.

Guion orientativo:

- 0:00-0:20. Presentación del problema y del objetivo.
- 0:20-1:15. Creación o selección de un escenario y configuración de workers.
- 1:15-1:45. Selección de políticas y ejecución.
- 1:45-3:30. Comparación de métricas y explicación de un compromiso observable.
- 3:30-4:15. Arquitectura o reproducibilidad, solo si aporta valor.
- 4:15-4:40. Limitaciones y cierre.

Antes de grabar:

- Preparar un escenario corto con diferencias visibles pero no manipuladas.
- Abrir `/health` antes de grabar para reactivar el servicio de Render.
- Limpiar datos de prueba irrelevantes.
- Ocultar notificaciones, credenciales y datos personales.
- Ensayar el flujo completo y medir su duración.
- Usar una resolución y un tamaño de texto legibles.

Criterios de salida:

- El MP4 dura entre 2 y 5 minutos.
- Se ve el producto funcionando, no solamente diapositivas o código.
- La narración no afirma resultados generales a partir de un único escenario.
- El vídeo corresponde a la misma versión incluida en el ZIP.

## 5. Backlog opcional ordenado

Solo después de completar las fases obligatorias:

1. exportación de resultados en JSON o CSV
2. patrones de llegada adicionales
3. fallos, reintentos y backoff
4. varias repeticiones de escenarios aleatorios
5. gráfica de longitud de cola
6. importación de una lista genérica de tareas
7. demostración separada con una cola operativa real

No implementar varias opciones en paralelo. Seleccionar una, terminarla y
volver a verificar el flujo completo.

## 6. Seguimiento de progreso

Mantener una tabla como esta en el README o en un documento de seguimiento:

| Fase | Estado | Evidencia | Bloqueos | Próxima acción |
|---|---|---|---|---|
| 0. Inicialización | Pendiente |  |  |  |
| 1. Dominio | Pendiente |  |  |  |
| 2. Motor FIFO | Pendiente |  |  |  |
| 3. Políticas | Pendiente |  |  |  |
| 4. Generador y métricas | Pendiente |  |  |  |
| 5. API y persistencia | Pendiente |  |  |  |
| 6. Interfaz funcional | Pendiente |  |  |  |
| 7. Visualización | Pendiente |  |  |  |
| 8. Identidad visual | Pendiente |  |  |  |
| 9. Calidad y despliegue | Pendiente |  |  |  |
| 10. Entrega | Pendiente |  |  |  |
| 11. Vídeo | Pendiente |  |  |  |

Estados permitidos: `Pendiente`, `En curso`, `Bloqueada` y `Completada`.

Una fase solo se marca como completada cuando existe evidencia verificable:
tests, endpoint funcional, captura, documento actualizado o demostración.

## 7. Regla para tomar decisiones bajo presión de tiempo

Cuando una tarea amenace el calendario, aplicar este orden:

1. proteger la corrección del motor
2. proteger la comparación equivalente entre políticas
3. proteger la persistencia y recuperación de resultados
4. proteger el flujo web de extremo a extremo
5. proteger pruebas y documentación de ejecución
6. reducir gráficos y refinamientos visuales
7. eliminar funcionalidades opcionales

Nunca reducir la calidad ocultando errores, eliminando pruebas significativas o
presentando como implementado aquello que todavía está planificado.

