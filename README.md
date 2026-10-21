# FORCÉ — Alma en movimiento

Frontend de FORCÉ: Hero editorial y Etapa 2, «La joya flotante». Referencias obligatorias en el directorio padre: `design.md`, `architecture.md` y `AGENTS.md`.

## Desarrollo y verificación

```sh
npm install
npm run dev
npm run lint
npm run typecheck
npm run build
npm run test:e2e
```

Las pruebas usan Google Chrome instalado. Generan capturas en `artifacts/` y conservan trazas si fallan. Cubren 390 y 1440 px con Axe, teclado, consola, CTA, movimiento reducido, contenido sin JavaScript, profundidad al scroll y muestreo de la entrada animada. También capturan 360, 430, 768, 900 y 1280 px.

El build genera `out/`, listo para un servidor de archivos estáticos. `next start` no corresponde a este modo. Para inspeccionar la exportación con Python disponible:

```sh
python -m http.server 4174 --bind 127.0.0.1 --directory out
```

En otra terminal PowerShell:

```powershell
$env:PLAYWRIGHT_BASE_URL='http://127.0.0.1:4174'
npm run test:e2e
```

## Composición y límites

- `app/page.tsx`: composición de la ruta de Inicio.
- `features/home/components/home-hero.tsx`: coreografía Motion y profundidad mediante motion values; un efecto de montaje inicia la mejora progresiva sobre HTML visible.
- `features/home/components/organic-stroke.tsx`: trazos SVG propios para móvil y escritorio.
- `components/layout/site-header.tsx`: navbar global con tres piezas persistentes, layout animations y springs de Motion. Se compacta después de 80 px y vuelve al estado inicial por debajo de 32 px para evitar oscilaciones. Conserva el espacio original del encabezado y el Hero.
- `components/layout/navigation.css`: geometría, superficies, safe areas y paneles responsive.
- `components/ui/animated-panel.tsx`: base visual compartida sobre `dialog.showModal()`, foco contenido en ambos sentidos, Escape, cierre exterior y retorno de foco. AnimatePresence conserva la salida; los controles de salida quedan inertes.
- `features/search/components/search-panel.tsx`: formulario con estados inicial, carga, error y catálogo en preparación; cancela consultas obsoletas. El adaptador reemplazable vive en `services/catalog/catalog-service.ts`.
- `stores/cart-store.ts`: modelo de lectura Zustand tipado, compartido por contador y drawer vacío. Las mutaciones, variantes y persistencia se incorporarán con la etapa funcional del carrito.
- `components/ui/editorial-link.tsx`: CTA semántico con foco, feedback táctil y transición de superficie.
- `app/globals.css`: tokens y composición editorial responsive.
- `lib/editorial-image-loader.ts`: selección de WebP previamente generados, sin optimización en un servidor.

`/catalogo`, las tres categorías prerenderizadas y `/preguntas-frecuentes` son destinos provisionales explícitos. La navegación funciona; todavía no hay productos, políticas comerciales, filtros ni pedidos. Búsqueda y carrito tienen su interfaz preparada, sin simular datos comerciales. Los nombres y slugs de categorías se centralizan en `data/categories.ts`.

Las pruebas de `e2e/navigation.spec.ts` cubren transformación y reversión, menú, búsqueda, carrito vacío, enlaces, foco, Tab y Mayús+Tab, Escape, cierre exterior, aperturas rápidas, scroll del fondo, consola, Axe y capturas en 390 y 1440 px. También comprueban desbordamientos en 360, 430, 768 y 1280 px. La contención modal compensa el ancho de la scrollbar y restaura los estilos al cerrar; no modifica el scroll de navegación fuera de los paneles.

Se deshabilitó la precarga automática de enlaces: Next 16.4.2 solicita un segmento de catálogo con una ruta distinta del archivo emitido en la exportación. Las pruebas contra `out/` verifican navegación sin ese 404. También se retiraron `cacheComponents` y `partialPrefetching` del scaffold por su incompatibilidad con la exportación estática.

## Recursos

Las fotografías derivan exclusivamente de `../public/assets/ProductIMG/Estilo Alice 1.jpg` e `Ibizas 1.jpg`. Los originales permanecen intactos. Los WebP conservan su proporción; Alice tiene variantes de 640, 960 y 1440 px e Ibizas de 320 y 640 px. El logo WebP procede de `../public/assets/logo sin fondo.png`, recortando únicamente el margen transparente. El icono usa ese mismo recurso sobre taupe.

El Hero utiliza ahora `public/assets/editorial/alice-clean-{640,960,1440}.webp`. Se retiró el monograma FF con la herramienta integrada ImageGen, solicitando: «Eliminar únicamente la marca circular FF/Forcé entre los zapatos y restaurar la pared crema, conservando composición, calzado, piel, tejidos, luz y colores». Del resultado se compuso exclusivamente un parche de pared de 144 × 144 px, en x=563, y=1132 sobre el original de 1440 × 1800, con borde suavizado. Antes de comprimir los WebP, la comparación del maestro PNG confirmó cero píxeles modificados fuera de esa región. Se conservan tanto los originales como los WebP anteriores.

El medallón del encabezado conserva una proporción 1:1, de 80 px en móvil y 96 px en escritorio; el gráfico oficial mantiene su proporción interna. La composición móvil acerca el CTA y agrupa la foto secundaria con su texto. Los trazos quedan debajo de las fotografías; la profundidad de scroll usa un spring amortiguado de Motion y el movimiento reducido mantiene el contenido estático. Las pruebas incluyen proporción del logo, distancia al CTA y separación del pie de foto a 1100, 1280 y 1440 px.

Bodoni Moda y Source Serif 4 se sirven localmente con `next/font/local`. Sus licencias OFL están en `public/fonts/`.

## Alcance de la validación

Etapa 2: lint, TypeScript estricto y build estático completados; 9 pruebas Playwright aprobadas, incluidas las regresiones del Hero y auditorías Axe de los tres paneles. Se inspeccionaron las capturas del estado flotante, menú, búsqueda y carrito en 390 y 1440 px. jscpd no encontró clones exactos con el umbral de 12 líneas/80 tokens en componentes, features, hooks, stores y servicios.

Diagnóstico puntual CDP en Chrome local, **modo desarrollo**: scroll, apertura de búsqueda, escritura y cierre acumularon 9 layouts, 54 recálculos de estilos y unos 136 ms de trabajo del hilo principal; heap JS observado de unos 14 MB. Esta muestra no equivale a Lighthouse, Core Web Vitals de producción ni medición en un teléfono físico. Chrome DevTools MCP no estuvo disponible. Se conserva el aviso previo del loader de la imagen Ibizas en desarrollo; no produjo errores de consola ni fallos del build.

Se verificó Chrome de escritorio con viewports responsive y emulación de movimiento reducido; esto no acredita pruebas en un teléfono físico ni en Safari. Chrome DevTools MCP no estuvo disponible; se usaron Playwright CLI, Playwright Test, Axe y una consulta al protocolo DevTools desde Playwright. No se ejecutó Lighthouse ni se atribuyen puntuaciones de rendimiento.

`npm audit --omit=dev` no reportó vulnerabilidades de producción. La auditoría completa reportó cinco avisos altos en la cadena de ESLint heredada (`braces` → `micromatch` → `fast-glob` → plugin/config de Next). No se aplicó el downgrade mayor propuesto por `npm audit fix --force`.
