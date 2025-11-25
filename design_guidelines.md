# Diseño para Aplicación Web para Personas Mayores

## Enfoque de Diseño
**Sistema de Diseño:** Material Design adaptado con principios de accesibilidad para personas mayores
**Justificación:** Interface funcional con elementos grandes, contrastes altos y navegación simplificada

## Elementos de Diseño Principales

### A. Paleta de Colores
**Modo Claro (Principal):**
- Primario: 290 85% 55% (violeta/magenta vibrante y moderno)
- Secundario: 15 90% 62% (coral/naranja cálido y energético)
- Acento: 180 75% 50% (turquesa brillante y refrescante)
- Fondo: 280 40% 98% (fondo cálido con tinte violeta)
- Texto: 280 20% 15% (gris oscuro con tinte violeta para máximo contraste)

**Modo Oscuro:**
- Primario: 290 75% 62% (violeta brillante)
- Secundario: 15 85% 65% (coral luminoso)
- Acento: 180 70% 55% (turquesa vibrante)
- Fondo: 280 25% 12% (fondo oscuro con tinte violeta)
- Texto: 280 10% 95% (texto claro con tinte violeta)

### B. Tipografía
**Fuentes:** Inter vía Google Fonts
- Títulos: 24px-32px, peso 600-700
- Cuerpo: 18px-20px (más grande que estándar), peso 400
- Botones: 18px, peso 500
- Interlineado: 1.6 para mejor legibilidad

### C. Sistema de Espaciado
**Unidades Tailwind:** 4, 6, 8, 12, 16
- Márgenes internos: p-6, p-8
- Espaciado entre elementos: gap-4, gap-6
- Contenedores: max-w-4xl con mx-auto

### D. Librería de Componentes

**Navegación:**
- Tarjetas grandes (min 120px altura) con iconos y texto
- Botones principales: tamaño mínimo 48px altura
- Breadcrumbs simplificados para orientación

**Formularios:**
- Campos de entrada grandes (h-14)
- Labels claros y visibles
- Checkboxes aumentados (w-6 h-6)
- Espaciado generoso entre campos

**Visualización de Datos:**
- Calendarios con celdas grandes y texto legible
- Galería con miniaturas grandes y navegación táctil
- Gráficos simples con colores contrastantes

**Overlays:**
- Modales con fondos semitransparentes
- Confirmaciones claras para acciones importantes
- Notificaciones persistentes y visibles

### E. Iconografía
**Librería:** Lucide React (iconos modernos y personalizables)
- Tamaño mínimo: 24px
- Siempre acompañados de texto descriptivo
- Iconos universalmente reconocibles
- Colores vibrantes que coinciden con la paleta principal

## Principios de Accesibilidad Específicos

**Contraste:** Mínimo 4.5:1 en todos los elementos
**Tamaño de Toque:** Mínimo 44px para elementos interactivos
**Espaciado:** Generoso entre elementos clickeables
**Feedback Visual:** Estados claros para hover, focus y active
**Modo Oscuro:** Implementación consistente en toda la aplicación

## Consideraciones Especiales

**Navegación Simple:** Máximo 3 niveles de profundidad
**Confirmaciones:** Diálogos claros para acciones irreversibles
**Timeouts:** Avisos visuales antes de expiración de sesión
**Texto:** Lenguaje claro, evitar jerga técnica
**Elementos Táctiles:** Optimizados para uso con dedos en tablets

## Estructura de Páginas

**Dashboard/Menú Principal:** Grid de 2x3 con tarjetas grandes
**Formularios:** Una columna, campos espaciados verticalmente
**Listas:** Elementos grandes con separadores claros
**Administración:** Tablas responsivas con acciones claramente marcadas

Este diseño prioriza la funcionalidad y accesibilidad sobre la decoración, manteniendo una estética moderna pero funcional específicamente adaptada para usuarios mayores.