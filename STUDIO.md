# FORCÉ Studio — Etapas 10B.1, 10B.2 y Order Atelier 10B.3

## Alcance

Autenticación Supabase en navegador, autorización Laravel, dashboard operativo, centro de pedidos y Order Atelier. Todas las cifras y solicitudes se obtienen de Laravel después de autorizar la sesión. Las únicas escrituras de Studio son cambios explícitos de estado comercial o verificación de pago mediante Laravel. No hay datos de relleno, integración del checkout público ni modificaciones del backend o esquema Supabase.

## Desarrollo

1. Copiar `.env.example` a `.env.local` y completar **únicamente** URL Supabase, clave publicable y URL de API. Obtener la clave publicable en Supabase Dashboard → Settings → API Keys. No usar `service_role`, claves secretas, contraseña PostgreSQL o secretos JWT.
2. Iniciar Laravel conforme a su README, con sus credenciales y permisos ya configurados. Permitir el origen exacto del frontend en `CORS_ALLOWED_ORIGINS` de Laravel (por ejemplo `http://localhost:3000`). `localhost` y `127.0.0.1` son orígenes diferentes.
3. `npm install` y `npm run dev`; visitar `/admin`. La cuenta debe existir en Supabase Auth y su UUID debe estar autorizado en `public.admin_users`. Studio no crea cuentas ni concede permisos.
4. Producción: `NEXT_PUBLIC_FORCE_API_URL=https://api.force.sv/api/v1`, URL HTTPS del proyecto Supabase y clave publicable. Reconstruir el sitio después de cambiar variables públicas: Next.js las fija durante el build. `npm run build` genera `out/`, incluyendo `admin/index.html`, `admin/dashboard/index.html` y `admin/pedidos/index.html`. El hosting debe resolver directorios a `index.html` y servir esos archivos al recargar. No hace falta servidor Next.js.

HTTP se permite exclusivamente en direcciones de loopback para desarrollo; en móvil usar un origen HTTPS accesible y configurar CORS. No usar `localhost` para apuntar a otra computadora desde el teléfono.

## Arquitectura

- `app/layout.tsx`: fuentes, estilos base y enlace para saltar al contenido.
- `app/(boutique)/layout.tsx`: header y footer originales. Las páginas públicas se trasladaron sin cambios; sus URLs siguen iguales.
- `app/admin/layout.tsx`: metadatos noindex, estilos limitados a `.force-studio`, provider y barrera visual. Supabase solo se importa desde esta rama.
- `features/studio/config.ts` y `supabase.ts`: configuración pública validada y cliente oficial único, sin SSR/cookies de Next.js.
- `auth-provider.tsx`: estados explícitos de restauración, verificación, acceso autorizado/denegado, sesión vencida y servicio inaccesible. Suscripción síncrona a Auth; verificación aplazada, cancelable y protegida por generación para descartar respuestas viejas. Cada nuevo token se verifica con `/admin/me`.
- `api.ts` / `contracts.ts`: cliente JSON tipado y contrato de las respuestas reales. Token obtenido del SDK al solicitar, sin credenciales de cookies; cancelación, errores HTTP tipados y bloqueo de llamadas protegidas antes de autorización. Order Atelier reutiliza `api.order`, `api.status` y `api.paymentStatus` sin crear otro cliente.
- `ui.tsx`: campos, botones, avisos, badges, skeleton, revelados y contenedores editoriales reutilizables.
- `shell.tsx`: navegación responsive, cuenta, cierre y foco. Las rutas privadas muestran login directamente si no hay sesión; al entrar se conserva la ruta solicitada. `/admin` conduce a dashboard tras autorizar.
- `dashboard.tsx`: cinco indicadores, distribución por los seis estados comerciales, subtotal solicitado DEMO, conteos por estado del pago y cinco solicitudes recientes. Dos consultas independientes y cancelables; actualización explícita, sin sondeo periódico.
- `orders.tsx`: centro de pedidos con búsqueda debounced de 350 ms, filtros, orden y paginación del servidor. `useSearchParams` está dentro de Suspense para conservar la exportación estática. La URL conserva las selecciones; cada interacción compone sobre la URL más reciente y el cambio de filtros reinicia la página.
- `order-domain.ts`: etiquetas en español, validación/normalización de los únicos parámetros permitidos, fechas en El Salvador y presentación de importes USD.
- `orders-filters.tsx` / `orders-view.tsx`: filtros de escritorio y bottom sheet nativo con Motion, Escape y retorno de foco; tabla semántica con tarjetas en contenedores pequeños. El detalle futuro se indica sin controles que aparenten estar disponibles.
- `use-studio-resource.ts`: estado exclusivamente en memoria, cancelación al cambiar consulta o desmontar y descarte de respuestas antiguas. La misma consulta conserva su resultado mientras se actualiza explícitamente; al cambiar filtros se ocultan los resultados anteriores. Sin caché persistente ni reintentos automáticos.
- `operational-ui.tsx` / `operations.css`: indicadores, badges semánticos, skeletons, errores recuperables, estados vacíos y estilos limitados a Studio.

## Contrato operativo de 10B.2

- `GET /api/v1/admin/dashboard`: `data.requests`, `data.by_status`, `data.by_payment_status`, `data.requested_subtotal`, `currency`, `is_demo`, `notice`. Los registros de conteo vacíos también pueden llegar como `[]` desde Laravel y se representan como cero.
- `GET /api/v1/admin/orders`: listado paginado con `data` y `meta` (`page`, `per_page`, `total`, `last_page`, `is_demo`). Centro de pedidos: 12 por página; actividad reciente: 5, con orden `-created_at`.
- Búsqueda exclusivamente por `reference`, prefijo literal `DEMO-`, máximo 40 caracteres, letras mayúsculas/números/guiones. No se busca por nombre, correo, dirección ni por coincidencias de la página actual.
- Filtros `status` y `payment_status`; ordenamientos `-created_at`, `created_at`, `subtotal`, `-subtotal`; página de 1 a 10000. Las URL inválidas bloquean la consulta y ofrecen restablecer filtros.
- Indicadores: nuevos, pendientes de gestión **calculados como nuevos + contactados**, confirmados, entregados y total. Sin comparaciones de períodos ni porcentajes de crecimiento. Las barras muestran la proporción de cada estado respecto al total; el subtotal se identifica siempre como referencia DEMO, nunca ingresos.
- `GET /api/v1/admin/orders/{id}` se inspeccionó para conocer su contrato, pero no se invoca. No se modifica el backend para adaptar respuestas.

## Seguridad y límites

Supabase administra contraseña, persistencia de sesión y renovación con su SDK. La sesión utiliza la clave local `force-studio-auth`; se borra al cerrar sesión. Como cualquier SPA con sesión persistente en navegador, requiere prevención de XSS, dependencias actualizadas y un hosting seguro. No se persisten respuestas administrativas, pedidos ni formularios; contraseña se limpia tras cada envío. No hay logs de credenciales.

La sesión guardada **no concede permiso**. Laravel valida el token y `admin_users`; Studio exige `/admin/me` con `is_admin: true` e identidad coincidente. Los errores 401 retiran acceso y solicitan reautenticación; 403 muestran acceso denegado con cierre; errores de conexión/servicio ofrecen reintento sin contenido privado. Cerrar sesión elimina inmediatamente la interfaz privada, aborta solicitudes y solicita revocación global; si no hay conexión, se limpia la sesión local. La revocación remota no puede garantizarse sin conexión y los access tokens emitidos conservan su expiración normal en Supabase.

La protección de rutas y `noindex` son medidas visuales, **no autorización de servidor**. Los HTML exportados solo contienen el estado inicial de carga, sin datos administrativos. Todo endpoint debe seguir protegido por Laravel.

## Verificación

`npm run lint`, `npm run typecheck`, `npm run build`.

Las pruebas `e2e/studio.spec.ts` y `e2e/studio-operations.spec.ts` usan Supabase y Laravel interceptados con contratos reales, sin cuentas reales ni cambios remotos. Los datos de muestra viven exclusivamente en `e2e/studio-operational-fixtures.ts`; no se importan desde la aplicación. Para ejecutarlas contra desarrollo: configurar las tres variables públicas con URL de Supabase de pruebas, clave publicable de pruebas y API loopback; iniciar Next.js y ejecutar `PLAYWRIGHT_BASE_URL` apuntando al servidor con `npx playwright test e2e/studio-operations.spec.ts`. Las pruebas no son evidencia de acceso a una cuenta real.

Verificación 10B.2 (24 de octubre de 2026): lint, TypeScript y build/export aprobados; tres pruebas unitarias de parámetros del contrato y diez casos operativos Playwright aprobados. Incluyen las resoluciones 390/768/1440 px, movimiento reducido, cifras, filtros combinados, orden, paginación, recarga, URL/retroceso, cero solicitudes, búsqueda sin coincidencias, actualización, errores 401/403/500/conexión, respuestas atrasadas, limpieza durante debounce y retirada de datos al cerrar sesión. Axe sin infracciones en dashboard/pedidos a 390 y 1440 px y en el sheet móvil. Prueba pública de Hero/navbar/footer aprobada. Comparación SHA-256 de 89 archivos: backend y boutique pública conservan su contenido previo a 10B.2. Capturas `artifacts/studio-10b2-*.png` con datos de pruebas (excluidas de Git).

Pendiente externo: completar configuración real y comprobar una sesión autorizada contra Supabase Auth y Laravel. No se utilizaron credenciales reales ni se alteraron registros remotos durante estas pruebas.

## Próximas etapas

Refinamiento estético global de Studio, reservado para otra etapa. Antes de dar por verificada la integración auténtica de escrituras, hace falta una sesión autorizada y permiso del propietario para actuar sobre un pedido DEMO controlado. Las pruebas automatizadas de esta entrega no modifican pedidos remotos.

## Order Atelier — 10B.3

### Archivos y recorrido

- Nuevos: `atelier-domain.ts`, `atelier-content.tsx`, `order-atelier.tsx`, `use-order-atelier.ts`, `atelier.css`, `data-context.tsx`.
- Integración: `orders.tsx`, `orders-view.tsx`, `use-studio-resource.ts`, `shell.tsx` y el layout administrativo. La boutique y Laravel se conservan.
- Apertura desde referencias y enlaces de filas/tarjetas. URL estática `/admin/pedidos/?pedido=<uuid>` que conserva filtros, búsqueda y página. UUID inválido se rechaza antes de consultar la API; 404 ofrece regresar al listado. Abrir/cerrar no vuelve a consultar innecesariamente el listado.
- Drawer de escritorio y pantalla completa móvil con diálogo nativo `showModal()`, Motion, foco, Escape, fondo sin scroll y movimiento reducido. Cerrar restaura foco al origen si sigue disponible o al contenido como alternativa. Atrás/Adelante y recarga mantienen el contexto.
- Artículos, variantes, cantidades, precio unitario y total de línea proceden de Laravel. El subtotal del servidor se presenta en encabezado y resumen; no se sustituye por cálculos locales. Se usa una composición tipográfica para evitar fotografías asociadas incorrectamente.
- Contacto, dirección, indicaciones, fecha/hora en El Salvador, copia de referencia y correo con feedback accesible. Sin datos telefónicos, tarifas, transportistas ni comprobantes inventados.

### Operaciones y sincronización

`GET /api/v1/admin/orders/{id}` carga la ficha. `PATCH .../{id}/status` envía exclusivamente `{status}` y `PATCH .../{id}/payment-status` exclusivamente `{payment_status}`. Cada cambio requiere confirmación; un bloqueo síncrono impide PATCH duplicados y no se hacen reintentos automáticos de escrituras. La UI solo cambia tras respuesta válida del servidor.

Transiciones comerciales: nuevo → contactado → confirmado → enviado → entregado; cancelación desde nuevo/contactado/confirmado. Entregado y cancelado son definitivos. Pago, de forma independiente: sin verificar → pendiente de verificación → verificado. Laravel permite repetir el mismo estado; la UI omite esa operación innecesaria.

`data-context.tsx` conserva únicamente una revisión de invalidación dentro de la sesión autorizada, sin datos personales ni tokens. Una actualización confirmada invalida listados y métricas montados; se ocultan sus resultados anteriores hasta revalidar. El dashboard se consulta al volver. Una última página vacía tras un cambio se ajusta a la última página real conservando filtros. No hay polling ni caché persistente. Cerrar sesión desmonta el contexto y los recursos.

Durante PATCH se bloquean cierre y acciones incompatibles; se conserva el pedido activo ante Atrás y se avisa al intentar abandonar/recargar. Esto evita cierres accidentales, pero no puede garantizar que abortar una conexión detenga una transacción ya recibida por Laravel.

Ante 409 se retiran los datos obsoletos, se vuelve a consultar el pedido y se invalidan los módulos relacionados. Ante 422/500/conexión se informa y se conserva el último estado confirmado, con consulta explícita antes de reintentar. Un fallo de red no demuestra que el servidor haya rechazado la operación. Los 401/403 usan la barrera de sesión existente y retiran el detalle.

### Límites del backend

Las transiciones se validan bajo bloqueo de fila, pero la API no ofrece `If-Match`, versión esperada o comparación del estado leído por el cliente. Por eso no todos los cambios simultáneos producen 409: una transición todavía válida sobre el estado más reciente puede aceptarse. No se promete detección universal de conflictos ni historial de auditoría inmutable, porque no hay un contrato de auditoría expuesto.

No se modifican precios, artículos, cantidades, variantes, inventario ni datos de contacto/entrega. Verificado sigue siendo una marca administrativa DEMO, nunca confirmación bancaria de un cobro real.

### Verificación de 10B.3

Lint sin errores/advertencias, TypeScript y exportación estática aprobados. Trece casos de Order Atelier pasaron entre ejecuciones acotadas: consulta y cambios a 390/768/1440 px, copia, contexto/recarga/Atrás/Adelante, pago independiente, bloqueo de doble envío y cierre durante PATCH, cancelación/entrega definitivas, 404/UUID inválido, 409 con reconsulta, 422/500/red, 401/403, lectura obsoleta, ajuste de última página y subtotal visible en encabezado. Axe sin infracciones en el detalle de las tres resoluciones verificadas. Cinco pruebas unitarias de transiciones y consultas, más regresiones de filtros/URL y boutique pública, aprobadas.

Se corrigió una carrera entre navegación Atrás y cierre inmediato con movimiento reducido conservando explícitamente el pedido de la escritura activa. También se verificó que invalidar una coincidencia en la última página ajusta la paginación sin borrar filtros.

Las pruebas usan exclusivamente pedidos en memoria dentro de `e2e/atelier-admin-fixtures.ts`, con respuestas que respetan los contratos inspeccionados. No se iniciaron escrituras remotas. La integración auténtica de PATCH queda pendiente de autorización del propietario para un pedido DEMO controlado; no se afirma que una prueba interceptada demuestre una escritura en Supabase. La autenticación/renovación existente se reutiliza; no se modificó su implementación.

Comparación SHA-256 de 89 archivos de backend y boutique: contenido conservado. Capturas locales `artifacts/order-atelier-390.png`, `order-atelier-768.png` y `order-atelier-1440.png` con datos de prueba. No hay segmentos dinámicos administrativos ni dependencias nuevas.

Referencias: [Auth con contraseña](https://supabase.com/docs/reference/javascript/auth-signinwithpassword), [eventos Auth](https://supabase.com/docs/reference/javascript/auth-onauthstatechange), [exportación estática](https://nextjs.org/docs/app/guides/static-exports).
