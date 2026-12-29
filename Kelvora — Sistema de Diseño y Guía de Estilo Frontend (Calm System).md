# **Kelvora — Sistema de Diseño y Guía de Estilo Frontend (Calm System)**

**Versión:** 1.0  
**Ámbito:** Aplicación web corporativa de revisión de facturas y detección de señales de fraude (React \+ TypeScript, bilingüe ES/EN).  
Propósito: Establecer los fundamentos visuales, tokens de diseño, anatomía de componentes y reglas estrictas de interfaz para garantizar consistencia absoluta a medida que el producto incorpore nuevos módulos, flujos de auditoría, vistas analíticas y controles administrativos.

# **1\. Filosofía Visual y Principios de Diseño**

Kelvora adopta la estética **Calm System**: un espacio digital sereno, editorial y financiero diseñado para reducir la fatiga cognitiva de analistas que revisan documentos críticos y toman decisiones de aprobación de pagos.

* **Calma operativa sobre estridencia:** La interfaz debe sentirse como papel de archivo de alta calidad combinado con instrumentación precisa. El color se usa con extrema moderación; los acentos solo aparecen para guiar la acción principal o señalar riesgo real.  
* **Jerarquía editorial (Presencia \+ Equilibrio):** Se combina una tipografía Serif de alto contraste para dar autoridad y calma en títulos y cifras clave, con una Sans geométrica/humanista para lectura rápida de datos tabulares, filtros y formularios.  
* **Transparencia determinista:** Ninguna alerta o decisión visual debe presentarse como una "caja negra". Toda advertencia de riesgo debe acompañarse de contexto verificable (regla disparada, valores comparados, trazabilidad de auditoría).  
* **Espacio negativo como estructura:** Antes de agregar líneas divisorias, recuadros anidados o fondos contrastantes, se debe utilizar espaciado generoso para agrupar y separar información.  
* **Cero colores neón:** Queda terminantemente prohibido el uso de tonos fluorescentes, saturaciones altas, brillos exteriores (glows) o degradados llamativos, tanto en modo claro como en modo oscuro.

# **2\. Sistema de Color y Tokens Semánticos**

Todos los estilos deben consumir variables CSS semánticas (`var(--...)`) y nunca valores hexadecimales dispersos en componentes.

## **2.1 Paleta Base (Calm System)**

| Nombre | Hex | Rol Principal |
| :---- | :---- | :---- |
| Forest | `#0F5132` | Color de marca, acciones primarias, estados activos, foco, barras de progreso. |
| Forest Deep | `#0B3D26` | Estado hover de botones primarios y énfasis de alto contraste. |
| Mint | `#B7D9C1` | Acentos suaves, fondos de confirmación/éxito, iconos de estado aprobado. |
| Ivory | `#FAF9F4` | Lienzo principal de la aplicación (canvas) en modo claro. |
| Ivory Elevated | `#FFFFFF` / `#FDFCF9` | Superficies de tarjetas, modales, inputs y cabeceras elevadas. |
| Stone | `#D6D3C8` | Bordes estructurales, divisores, pistas inactivas de controles y skeletons. |
| Stone Soft | `#EAE7DE` | Fondos sutiles de hover en filas, chips neutros y superficies secundarias. |

## **2.2 Escala de Textos y Estados Semánticos (Modo Claro — Predeterminado)**

| Token CSS | Valor | Uso Obligatorio |
| :---- | :---- | :---- |
| `--bg-canvas` | `#FAF9F4` | Fondo global de página (`body`). |
| `--bg-surface` | `#FDFCF9` | Tarjetas principales, paneles laterales, tablas. |
| `--bg-surface-elevated` | `#FFFFFF` | Modales, popovers, toasts, botones secundarios en reposo. |
| `--bg-subtle` | `#F3F1E9` | Cabeceras de tabla, celdas destacadas, botones secundarios hover, contenedores de tabs. |
| `--border-default` | `#D6D3C8` | Bordes de tarjetas, inputs, botones secundarios y divisores principales. |
| `--border-subtle` | `#E6E3DA` | Divisores internos entre filas de tabla y separadores ligeros. |
| `--text-primary` | `#18221D` | Títulos, contenido principal, importes y etiquetas activas. |
| `--text-secondary` | `#4E5A53` | Descripciones, subtítulos, metadatos y etiquetas de formulario. |
| `--text-muted` | `#7A857E` | Placeholders, micro-etiquetas uppercase, notas al pie y estados deshabilitados. |
| `--brand-primary` | `#0F5132` | Botones primarios, pestaña activa, switch encendido, check seleccionado. |
| `--brand-primary-hover` | `#0B3D26` | Hover sobre elementos `--brand-primary`. |
| `--brand-soft` | `#B7D9C1` | Círculo de ícono en toasts de éxito, acentos suaves de confirmación. |
| `--brand-tint` | `#EBF4EE` | Fondo muy suave para estados aprobados o seleccionados. |
| `--status-success-text` | `#0F5132` | Texto e indicador de estado aprobado / completado. |
| `--status-success-bg` | `#E6F2EA` | Fondo de badge de estado aprobado. |
| `--status-warning-text` | `#7A5316` | Texto de alertas de fraude o revisión requerida (ocre mineral apagado). |
| `--status-warning-bg` | `#F6EDD9` | Fondo de badges de alerta (`Importe inusual`, `Cambio de cuenta`, `Duplicado`). |
| `--status-warning-border` | `#E3CFA3` | Borde opcional de banners o badges de advertencia. |
| `--status-danger-text` | `#842E28` | Texto de estados fallidos, rechazados o acciones destructivas (terracota mate). |
| `--status-danger-bg` | `#F6E6E4` | Fondo de badges de error/rechazo y botones destructivos suaves. |
| `--status-danger-border` | `#E2C1BD` | Borde de alertas críticas o errores de validación. |
| `--status-neutral-text` | `#4E5A53` | Estados en cola, procesando o pendientes. |
| `--status-neutral-bg` | `#ECEAE2` | Fondo de badges neutros o etiquetas informativas. |

## **2.3 Modo Oscuro Mate (Bosque y Grafito — Sin Neón)**

El modo oscuro es opcional y debe mantener exactamente la misma serenidad editorial, sustituyendo el marfil por pizarra/grafito orgánico muy oscuro y usando tonos menta/salvia desaturados para legibilidad, nunca verdes fosforescentes.

| Token CSS | Valor Modo Oscuro | Notas |
| :---- | :---- | :---- |
| `--bg-canvas` | `#121714` | Fondo principal mate (grafito con subtono bosque). |
| `--bg-surface` | `#181F1B` | Tarjetas y contenedores de tabla. |
| `--bg-surface-elevated` | `#1F2823` | Modales, toasts y elementos flotantes. |
| `--bg-subtle` | `#242E28` | Hover de filas, pistas de tabs y fondos secundarios. |
| `--border-default` | `#2E3A33` | Bordes principales. |
| `--border-subtle` | `#25302A` | Divisores de filas. |
| `--text-primary` | `#F0EFE9` | Blanco marfil suave (evitar `#FFFFFF` puro en grandes bloques). |
| `--text-secondary` | `#B2BDB6` | Texto secundario. |
| `--text-muted` | `#7E8C84` | Placeholders y micro-etiquetas. |
| `--brand-primary` | `#1D6B46` | Verde bosque medio mate para botones activos. |
| `--brand-primary-hover` | `#247D53` | Hover controlado sin saturación neón. |
| `--brand-soft` | `#8CB89A` | Acentos e íconos positivos en modo oscuro. |
| `--status-warning-text` | `#DFB974` | Ocre arena suave. |
| `--status-warning-bg` | `#2E2618` | Fondo cálido oscuro para advertencias. |
| `--status-danger-text` | `#DF8E86` | Terracota clara apagada. |
| `--status-danger-bg` | `#301E1D` | Fondo oscuro para rechazos/fallos. |

## **2.4 Contraste y Accesibilidad**

* Todo texto normal debe cumplir mínimo **WCAG AA (4.5:1)** y textos grandes/títulos **3:1**.  
* Nunca depender exclusivamente del color para comunicar un estado o alerta de fraude: combinar siempre color \+ punto indicador o ícono \+ etiqueta textual explícita.

# **3\. Tipografía**

## **3.1 Familias Tipográficas**

* **Serif (Presencia):** `'Cormorant Garamond', Georgia, 'Times New Roman', serif`  
  * **Usos:** Logotipo/marca, títulos de página (`H1`), encabezados de sección importantes (`H2`), cifras KPI destacadas, títulos de modales y toasts, y texto de botones primarios/secundarios estilo píldora cuando sigan la estética editorial.  
* **Sans (Equilibrio y Claridad):** `'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`  
  * **Usos:** Cuerpo de texto, tablas, formularios, etiquetas de navegación, badges, micro-etiquetas en mayúsculas, filtros, subtítulos y descripciones operativas.  
* **Monospace (Precisión técnica):** `'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace`  
  * **Usos:** Exclusivamente para códigos IBAN/cuentas bancarias, números de factura alfanuméricos, comparaciones carácter por carácter (diffs), identificadores de auditoría y timestamps técnicos.

## **3.2 Escala Tipográfica**

| Rol | Familia | Tamaño | Peso | Line-Height | Letter-Spacing | Notas |
| :---- | :---- | :---- | :---- | :---- | :---- | :---- |
| Display / Marca | Serif | `28px–36px` (`1.75–2.25rem`) | `500–600` | `1.15` | `0.06em` o `-0.01em` | En cabecera principal o bienvenida. |
| Page Title (H1) | Serif | `28px–32px` (`1.75–2rem`) | `500` | `1.2` | `-0.01em` | Un único H1 por vista. |
| Section Title (H2) | Serif | `20px–24px` (`1.25–1.5rem`) | `500–600` | `1.25` | `-0.005em` | Tarjetas principales, modales o paneles. |
| Card / Subheading (H3) | Sans | `15px–16px` (`0.9375–1rem`) | `500–600` | `1.4` | `0` | Subsecciones y encabezados de grupo. |
| Body Default | Sans | `14px` (`0.875rem`) | `400` | `1.55` | `0` | Texto estándar en tablas y formularios. |
| Body Light (Respiro) | Sans | `14px–15px` | `300–400` | `1.6` | `0.005em` | Subtítulos y textos explicativos. |
| Body Small | Sans | `13px` (`0.8125rem`) | `400–500` | `1.45` | `0` | Metadatos secundarios, notas, badges. |
| Micro-Label (Eyebrow) | Sans | `10px–11px` (`0.625–0.6875rem`) | `500–600` | `1.3` | `0.12em–0.16em` | Siempre uppercase en `--text-muted`. |
| KPI / Cifra destacada | Serif / Sans | `24px–30px` | `500` | `1.1` | `-0.01em` | Requiere `tabular-nums`. |

## **3.3 Reglas Numéricas Obligatorias**

* Todo valor monetario, porcentaje, fecha y contador en tablas o tarjetas debe aplicar `font-variant-numeric: tabular-nums` para mantener alineación vertical perfecta.  
* Las columnas de importes en tablas siempre se alinean a la derecha (`text-align: right`).

# **4\. Espaciado, Retícula, Radios y Elevación**

## **4.1 Escala Espacial (Base 4px)**

Utilizar exclusivamente múltiplos de `4px`:

* `4px` (`0.25rem`): separación mínima entre ícono pequeño y texto o entre etiqueta y badge.  
* `8px` (`0.5rem`): separación entre elementos relacionados (chips, controles de una misma barra).  
* `12px` (`0.75rem`): padding vertical de filas compactas, separación entre label e input.  
* `16px` (`1rem`): separación estándar entre campos de formulario y columnas internas.  
* `20px–24px` (`1.25–1.5rem`): padding interno de tarjetas, modales y paneles laterales (`--space-card`).  
* `32px` (`2rem`): separación vertical entre bloques funcionales de una misma página.  
* `40px–48px` (`2.5–3rem`): separación entre secciones mayores y márgenes superiores/inferiores del lienzo.

## **4.2 Retícula y Breakpoints**

* **Ancho máximo del contenedor principal:** `1200px` (hasta `1280px` en vistas de revisión dividida documento \+ formulario).  
* **Padding horizontal del contenedor:** `16px` en móvil (`< 640px`), `24px` en tablet (`640px–1023px`), `32px–40px` en escritorio (`>= 1024px`).  
* **Grid responsivo:** 12 columnas en escritorio con `gap: 24px`; 6 columnas en tablet (`gap: 16px`); 1 columna apilada en móvil (`gap: 16px`).  
* **Vistas de detalle / revisión:** Layout de 2 columnas asimétricas (`55%–60%` visor de documento o evidencia / `40%–45%` panel de campos editables, alertas y acciones de auditoría). En pantallas `< 1024px`, apilar verticalmente con las acciones de decisión visibles sin ocultar contexto crítico.

## **4.3 Radios de Borde (`border-radius`)**

| Elemento | Radio |
| :---- | :---- |
| Tarjetas principales y contenedores de tabla | `20px` (`1.25rem`) |
| Modales, drawers y notificaciones (toasts) | `20px–24px` (`1.25–1.5rem`) |
| Botones, buscadores, pestañas segmentadas, switches, barras de progreso | `9999px` (Pill completo) |
| Inputs de formulario multilínea / selects estándar | `12px–14px` (o `9999px` para buscadores de una línea) |
| Checkboxes | `6px` |
| Badges de alerta / estado | `9999px` (pill) o `8px` (etiqueta rectangular suave) |

## **4.4 Elevación y Sombras**

Las sombras deben ser cálidas, suaves y difusas, evocando papel apoyado sobre piedra clara. Nunca usar sombras negras densas (rgba(0,0,0,0.25+)) ni sombras de color.

* **Nivel 0 (Plano / Enrasado):** Sin sombra, delimitado por `1px solid var(--border-default)`.  
* **Nivel 1 (Tarjetas y controles elevados):** `0 4px 20px -2px rgba(24, 34, 29, 0.045), 0 1px 3px rgba(24, 34, 29, 0.03)`.  
* **Nivel 2 (Inputs interactivos / Botones secundarios / Thumb de switch):** `0 2px 8px rgba(24, 34, 29, 0.06)`.  
* **Nivel 3 (Modales, Dropdowns, Toasts):** `0 14px 36px -6px rgba(24, 34, 29, 0.10), 0 4px 12px rgba(24, 34, 29, 0.04)`.  
* **En Modo Oscuro:** Reducir la dependencia de sombras y reforzar ligeramente el contraste de los bordes (`1px solid var(--border-default)`).

# **5\. Biblioteca de Componentes y Anatomía**

Todo nuevo componente debe seguir las especificaciones exactas de la línea visual Calm System:

## **5.1 Botones**

* **Forma:** Píldora (`border-radius: 9999px`), altura estándar `42px–44px` (`36px` para variante compacta en barras de herramientas), padding horizontal `20px–24px`.  
* **Primario (`Primary`):** Fondo `--brand-primary` (`#0F5132`), texto `--bg-canvas` (`#FAF9F4`), tipografía Serif `16px` peso `500` (o Sans `14px` peso `500` en acciones de tabla compactas). Puede incluir una flecha fina direccional (`→`) a la derecha con `gap: 10px`. Hover: `--brand-primary-hover`, ligera elevación (`translateY(-1px)`).  
* **Secundario (`Secondary`):** Fondo `--bg-surface-elevated`, borde `1px solid var(--border-default)`, texto `--text-primary`, sombra Nivel 2 suave. Hover: fondo `--bg-subtle`.  
* **Destructivo (`Danger`):** Nunca rojo neón. Variante suave con fondo `--status-danger-bg`, borde `1px solid var(--status-danger-border)` y texto `--status-danger-text`; o sólido contenido en `#842E28` con texto `#FAF9F4` únicamente para confirmaciones irreversibles (ej. confirmar rechazo final).  
* **Ghost / Terciario:** Fondo transparente, texto `--text-secondary`. Hover: fondo `--bg-subtle` y texto `--text-primary`.  
* **Focus visible (todos los controles interactivos):** `outline: 2px solid var(--brand-primary); outline-offset: 2px;`.

## **5.2 Buscador y Campos de Entrada**

* **Buscador principal (Search Pill):** Contenedor `border-radius: 9999px`, altura `44px`, fondo `--bg-surface-elevated`, borde `1px solid var(--border-default)`, sombra Nivel 2 suave. Ícono de lupa fino (`stroke-width: 1.5`) a la izquierda (`16px` de margen), campo de texto sin borde interno con placeholder en `--text-muted`, divisor vertical `1px solid var(--border-subtle)` a la derecha seguido de un botón opcional de filtros avanzados.  
* **Inputs de formulario (edición de campos):** Altura `40px–42px`, `border-radius: 12px`, fondo `--bg-surface-elevated`, borde `1px solid var(--border-default)`. En foco: borde `--brand-primary` y halo muy sutil `0 0 0 3px rgba(15, 81, 50, 0.12)`.  
* **Etiquetas de campo:** Ubicadas arriba del input, Sans `12px–13px` peso `500` en `--text-secondary`, margen inferior `6px`. Errores de validación en `--status-danger-text` (`12px`) debajo del campo.

## **5.3 Switches y Checkboxes**

* **Switch:** Pista píldora `48px x 26px`. Estado apagado: fondo `--bg-subtle`, borde `1px solid var(--border-default)`. Estado encendido: fondo `--brand-primary`. Thumb circular de `20px` en `--bg-surface-elevated` con sombra Nivel 2 y transición suave (`200ms cubic-bezier(0.22, 1, 0.36, 1)`).  
* **Checkbox:** Caja cuadrada de `20px x 20px`, `border-radius: 6px`. Desmarcado: fondo `--bg-surface-elevated`, borde `1px solid var(--border-default)`. Marcado: fondo `--brand-primary`, borde `--brand-primary`, check blanco fino centrado.

## **5.4 Pestañas Segmentadas (Segmented Tabs) y Filtros**

* Contenedor píldora (`border-radius: 9999px`) con fondo `--bg-subtle`, borde `1px solid var(--border-default)` y padding interno `4px`.  
* Cada pestaña tiene `border-radius: 9999px`, padding `7px 16px`, texto Sans `13px` peso `500` en `--text-secondary`.  
* Pestaña activa: fondo `--brand-primary`, texto `--bg-canvas` (opcionalmente con Serif `14px` en grupos principales de navegación temporal o de vista) y sombra ligera.  
* Si se incluyen contadores por estado, mostrarlos discretamente junto al texto con `tabular-nums` y opacidad reducida (`0.8`).

## **5.5 Barras de Progreso y Sliders**

* **Barra de progreso:** Pista horizontal `height: 10px–12px`, `border-radius: 9999px`, fondo `--bg-subtle` con borde interior sutil. Relleno en `--brand-primary` con `border-radius: 9999px`.  
* **Metadatos de progreso:** Porcentaje alineado a la derecha en Sans `14px` peso `500` (`tabular-nums`). Debajo de la barra: micro-etiqueta en mayúsculas espaciadas a la izquierda (ej. `ESTADO DE REFERENCIA`) y relación numérica a la derecha (ej. `4 DE 5`).  
* **Slider:** Pista fina de `4px` en `--border-default`, segmento activo en `--brand-primary`, tirador circular de `18px` en `--bg-surface-elevated` con borde suave y sombra Nivel 2\.

## **5.6 Notificaciones (Toasts)**

* Tarjeta flotante en esquina inferior derecha (o superior derecha en escritorio), ancho `320px–380px`, `border-radius: 20px`, fondo `--bg-surface-elevated`, borde `1px solid var(--border-default)`, sombra Nivel 3, padding `16px 18px`.  
* **Anatomía horizontal:**  
  1. Círculo de `40px` a la izquierda: fondo `--brand-soft` (`#B7D9C1`) con ícono en `--brand-primary` para éxito; `--status-warning-bg` / `--status-warning-text` para advertencia; `--status-danger-bg` / `--status-danger-text` para error.  
  2. Bloque de texto central: Título breve en **Serif `18px–20px` peso `500`** (`--text-primary`) \+ subtítulo en **Sans `13px`** (`--text-secondary`).  
  3. Botón de cierre (`×`) fino en la esquina superior derecha en `--text-muted`.

## **5.7 Tablas de Datos Financieros**

* Contenedor tarjeta (`border-radius: 20px`, fondo `--bg-surface`, borde `1px solid var(--border-default)`, `overflow: hidden`).  
* **Cabecera (`thead`):** Fondo `--bg-subtle` o transparente con borde inferior `1px solid var(--border-default)`. Texto en micro-etiqueta uppercase (`11px`, tracking `0.10em`, `--text-muted`).  
* **Filas (`tbody tr`):** Altura mínima `54px`, padding de celda `14px 18px`, separador inferior `1px solid var(--border-subtle)`. Hover suave en `--bg-subtle` (`transition: background-color 150ms ease`).  
* **Estados:** Indicador circular de `7px–8px` a la izquierda del texto del estado (Forest/Mint para aprobado, Terracota para rechazado/fallido, Neutro/Stone para en lectura, Forest oscuro para listo para revisar).  
* **Alertas (Flags):** Badges contenidos en `--status-warning-bg` con texto `--status-warning-text` y borde sutil `--status-warning-border`. Máximo 2 líneas de altura; si hay múltiples alertas, apilar con `gap: 6px` sin saturar la fila.

## **5.8 Iconografía**

* Usar una librería de íconos lineales minimalistas (recomendado: **Lucide React**).  
* Grosor de trazo constante: `strokeWidth={1.5}` (nunca íconos rellenos pesados ni estilos mezclados).  
* Tamaños estandarizados: `14px` (badges/botones compactos), `16px` (botones estándar, inputs), `18px–20px` (navegación, cabeceras de tarjeta).  
* **Prohibido el uso de emojis** en cualquier elemento de la interfaz, títulos, botones o mensajes del sistema.

# **6\. Movimiento y Microinteracciones**

El movimiento debe transmitir calma y precisión física, nunca rebote infantil ni velocidad brusca.

* **Duraciones:**  
  * Hover y cambio de color/borde: `150ms`.  
  * Switches, pestañas activas, despliegue de filtros: `200ms`.  
  * Apertura/cierre de modales, drawers y toasts: `240ms–280ms`.  
* **Curva de aceleración estándar:** `cubic-bezier(0.22, 1, 0.36, 1)` (desaceleración orgánica suave).  
* **Estados de carga:** Usar skeletons en `--bg-subtle` con pulso muy tenue (opacidad `0.55` a `0.95` en `1.8s`), nunca spinners llamativos de alto contraste.  
* **Respeto de accesibilidad:** Acatar siempre `@media (prefers-reduced-motion: reduce)` desactivando desplazamientos y dejando solo transiciones de opacidad.

# **7\. Internacionalización (ES / EN) y Formato de Datos**

Kelvora opera de forma nativa en español e inglés; cualquier nuevo módulo debe diseñarse para ambos idiomas desde el inicio:

* **Claves de traducción:** Ningún texto visible puede estar hardcodeado en componentes; toda cadena debe provenir del diccionario i18n.  
* **Expansión de texto:** El español suele ocupar entre 15% y 25% más ancho que el inglés. Todos los botones, pestañas y cabeceras de tabla deben tolerar esa expansión sin truncarse abruptamente ni romper el layout.  
* **Formateo nativo (`Intl`):** Usar `Intl.NumberFormat` respetando la moneda propia de cada documento (EUR, GBP, USD, COP, etc.) y `Intl.DateTimeFormat` según el idioma activo.

# **8\. Reglas Estrictas de Diseño y Gobierno (Para IAs y Desarrolladores)**

Cualquier inteligencia artificial o desarrollador que extienda Kelvora debe cumplir obligatoriamente estas reglas antes de entregar código:

## **Reglas Obligatorias (DO)**

* **Usar exclusivamente tokens semánticos:** Definir y consumir variables CSS (`--bg-canvas`, `--brand-primary`, `--border-default`, etc.) para que tanto el modo claro como el oscuro funcionen automáticamente en cada nuevo módulo.  
* **Mantener la dualidad tipográfica Serif \+ Sans:** Usar Serif solo para presencia editorial (títulos principales, marca, cifras destacadas, títulos de toasts y botones primarios) y Sans para toda lectura operativa y tabular.  
* **Preservar el lenguaje de formas:** Tarjetas grandes con radio `20px`, controles de acción/búsqueda/tabs en píldora (`9999px`) y checkboxes en `6px`.  
* **Explicar siempre el porqué de cada alerta:** Cuando se añadan nuevas reglas de detección en el backend, su representación en UI debe mostrar el umbral, la evidencia comparada y el estado de la regla (activa, disparada o en espera por falta de histórico).  
* **Garantizar trazabilidad de auditoría:** Toda acción que modifique datos o cambie el estado de un documento debe reflejar quién realizó el cambio, cuándo ocurrió y la nota o motivo si aplica.  
* **Diseñar todos los estados de vista:** Cada nueva pantalla debe incluir diseño explícito para estado vacío (empty state), estado de carga (skeleton), estado de error recuperable y estado con datos.

## **Prohibiciones Absolutas (DON'T)**

* **Prohibido usar colores neón o fluorescentes:** Ningún tono cian eléctrico, verde lima brillante, magenta, púrpura vibrante o rojo saturado (`#FF0000`, `#00FF88`, etc.).  
* **Prohibido usar emojis en la UI:** Reemplazar siempre por íconos vectoriales lineales (`stroke-width: 1.5`).  
* **Prohibido usar gradientes estridentes o glassmorphism pesado:** Las superficies deben ser sólidas y táctiles (papel/piedra), con desenfoque mínimo únicamente en el backdrop oscuro de modales (`backdrop-filter: blur(4px)`).  
* **Prohibido anidar tarjetas con sombras dentro de tarjetas con sombras:** Si se requiere agrupar contenido dentro de una tarjeta, usar fondo `--bg-subtle` o un borde fino `--border-subtle` sin añadir sombra adicional.  
* **Prohibido saturar pantallas con KPIs decorativos:** Mostrar únicamente métricas accionables para el trabajo del analista.  
* **Prohibido romper la alineación tabular:** Nunca renderizar columnas numéricas sin `tabular-nums` ni alinearlas a la izquierda.

# **9\. Checklist de Verificación para Nuevas Funcionalidades**

Antes de aprobar o integrar una nueva pantalla o componente en Kelvora, verificar:

- [ ] ¿Todos los colores provienen de la paleta Calm System (Forest, Mint, Ivory, Stone y semánticos minerales) sin ningún color neón?  
- [ ] ¿Funciona correctamente en modo claro y modo oscuro mate manteniendo contraste WCAG AA?  
- [ ] ¿Respeta la jerarquía Cormorant Garamond (Serif) \+ Plus Jakarta Sans (Sans) \+ Monospace para códigos?  
- [ ] ¿Usa `tabular-nums` y alineación derecha en importes y cifras?  
- [ ] ¿Los radios de borde, espaciados (múltiplos de 4px) y sombras coinciden con los tokens definidos?  
- [ ] ¿Todos los textos existen en español e inglés y el layout soporta la expansión del texto en español?  
- [ ] ¿Se evitan emojis y se usan íconos lineales con `stroke-width: 1.5`?  
- [ ] ¿Están cubiertos los estados de carga, vacío, error y foco por teclado (`focus-visible`)?

