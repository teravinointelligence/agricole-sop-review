# Agricole — Sistema de Revisión y Aprobación de SOPs

## Resumen del Proyecto

Aplicación web para gestionar el ciclo completo de revisión, comentarios y aprobación de Manuales de Procedimientos Operativos Estándar (SOPs) del restaurante/tienda **Agricole — Tienda de Campo**.

Los SOPs se crean externamente y se almacenan en Google Drive organizados por departamento. Esta app gestiona el **workflow de aprobación en 3 niveles**, los comentarios de revisión, y el formateo final por IA al momento de la aprobación definitiva.

---

## Contexto de Negocio

**Agricole** es una tienda de campo / restaurante que opera con múltiples departamentos. Se están creando manuales SOP para estandarizar todas las operaciones. Los documentos se guardan en Google Drive en carpetas por departamento y necesitan pasar por un proceso formal de revisión y aprobación antes de considerarse oficiales.

### Departamentos

- Cocina del Campo (restaurante)
- Servicio / Piso
- Bar y Cafetería
- Almacén
- Mantenimiento
- Compras
- Sistemas
- Recursos Humanos
- Administración

### Sistemas existentes

Agricole utiliza **Soft Rest** para el restaurante (Cocina del Campo) y **Mr Tienda** para la tienda. Los SOPs se guardan actualmente en **Google Drive** en carpetas organizadas por departamento.

---

## Roles y Niveles de Aprobación

El sistema tiene **3 niveles jerárquicos de aprobación**. Cada SOP debe ser aprobado secuencialmente por los tres niveles antes de considerarse oficial.

### Nivel 1 — Gerente de Área

- Cada departamento tiene un jefe/gerente de área responsable.
- Solo puede revisar SOPs de su propio departamento.
- Es el primer nivel de revisión.
- Usuarios ejemplo: Chef Ejecutivo, Jefe de Bar, Jefe de Almacén (Germán), Jefe de Mantenimiento (Raymundo), Jefa de Compras (Martha), Jefe de Servicio.

### Nivel 2 — Gerente de Operaciones

- Revisa SOPs de **todos** los departamentos.
- Solo puede revisar después de que el Nivel 1 haya aprobado.
- Puede aprobar o rechazar con comentarios.

### Nivel 3 — Dirección General

- Aprobación final.
- Solo puede revisar después de que el Nivel 2 haya aprobado.
- Al aprobar, se dispara el **formateo automático por IA** del documento.
- Se registra la fecha de última actualización y se incrementa la versión.

> **IMPORTANTE**: En las Descripciones de Puesto y en el sistema, NO se deben mostrar nombres de personas, solo títulos de puesto. Ejemplo: "Gerente de Operaciones" en vez del nombre, "Chef Ejecutivo" en vez del nombre, "Jefa de Compras" en vez del nombre.

---

## Flujo Principal del Sistema

```
[Borrador] → [Enviar a Revisión]
                    ↓
         [Rev. Gerente de Área] ──rechaza──→ [Rechazado] → [Corrección] → [Reenviar]
                    ↓ aprueba + comentarios
         [Rev. Gerente Operaciones] ──rechaza──→ [Rechazado]
                    ↓ aprueba + comentarios
         [Rev. Dirección] ──rechaza──→ [Rechazado]
                    ↓ aprueba
         [Formateo IA automático]
                    ↓
         [SOP Aprobado ✅]
         (versión incrementada, fecha registrada)
```

### Estados posibles de un SOP

| Estado | Código | Descripción |
|--------|--------|-------------|
| Borrador | `draft` | Recién creado, aún no enviado a revisión |
| Rev. Gerente de Área | `pending_area` | En revisión por el gerente del departamento |
| Rev. Gerente Operaciones | `pending_ops` | Aprobado por área, en revisión por operaciones |
| Rev. Dirección | `pending_dir` | Aprobado por operaciones, en revisión final |
| Aprobado | `approved` | Aprobado por los 3 niveles, formateado por IA |
| Rechazado | `rejected` | Rechazado en algún nivel, requiere correcciones |

---

## Funcionalidades Requeridas

### 1. Autenticación y Login

- Pantalla de login con selección de perfil/usuario.
- Cada usuario tiene: nombre (título de puesto), rol (nivel), departamento(s) asignados, avatar/icono.
- En una primera versión puede ser login simplificado por selección de perfil.
- A futuro: autenticación real con email/contraseña o SSO con Google.

### 2. Dashboard Principal

- **Tarjetas de estadísticas**: Total de SOPs, En revisión, Aprobados, Rechazados.
- **Lista de SOPs** con información resumida: título, departamento, estado (badge de color), versión, autor, fecha última actualización, indicadores de aprobación por nivel (3 círculos: ✓/✗/pendiente).
- **Filtros**: por estado (todos, borrador, rev. área, rev. ops, rev. dirección, aprobados, rechazados), por departamento.
- **Botón "Nuevo SOP"** para registrar un nuevo manual.
- El dashboard muestra solo los SOPs relevantes al usuario según su rol:
  - Gerentes de área: SOPs de su departamento.
  - Gerente de operaciones y Dirección: todos los SOPs.

### 3. Detalle de SOP

Al hacer clic en un SOP se muestra:

- **Encabezado**: badge de estado, título, departamento, versión, autor, fecha.
- **Link a Google Drive**: botón para abrir el documento fuente en Drive.
- **Pipeline de aprobación visual**: 3 nodos conectados (Área → Operaciones → Dirección) mostrando estado de cada nivel (aprobado/rechazado/pendiente/actual), con fecha de cada aprobación.
- **Historial de comentarios**: lista cronológica de todos los comentarios, cada uno con: nombre del revisor (título de puesto), badge de rol, texto del comentario, fecha, nivel.
- **Panel de acción** (solo visible si el usuario puede actuar):
  - Campo de texto para comentarios/observaciones.
  - Botón "Aprobar y pasar al siguiente nivel".
  - Botón "Rechazar" (requiere comentario obligatorio).
  - Si es borrador y el usuario es autor: botón "Enviar a revisión".

### 4. Creación de Nuevo SOP

Modal/formulario con:

- **Título del SOP** (requerido)
- **Departamento** (selector de los 9 departamentos)
- **Link de Google Drive** (URL al documento en Drive, opcional al crear, requerido antes de enviar a revisión)
- Se crea con estado "Borrador" y versión "0.1"

### 5. Integración con Google Drive

- Cada SOP tiene un campo `driveLink` que apunta al documento en Google Drive.
- Botón visible para abrir el documento directamente en Drive.
- **A futuro** (fase 2): integración con Google Drive API para:
  - Listar automáticamente documentos de carpetas por departamento.
  - Verificar que el documento existe.
  - Posiblemente cargar el contenido para preview.

### 6. Formateo por IA (al aprobar en Nivel 3)

Cuando Dirección aprueba un SOP (nivel 3):

1. Se muestra una animación/indicador de "Formateando con IA...".
2. Se llama a la API de Claude (o similar) para estandarizar el documento:
   - Encabezados consistentes.
   - Numeración de secciones.
   - Formato de tablas.
   - Estructura conforme al manual de estilo de Agricole.
3. El documento formateado se actualiza en Google Drive (fase 2).
4. Se incrementa la versión (ej: 1.0 → 1.1).
5. Se registra la fecha de última actualización.

**Especificación del prompt de IA para formateo:**

```
Eres un asistente de formateo de documentos para Agricole — Tienda de Campo.
Tu tarea es estandarizar el siguiente SOP para que cumpla con el manual de estilo:

- Título principal: [Nombre del SOP] centrado, negrita, tamaño 16pt
- Encabezado de sección: negrita, tamaño 14pt, numerados (1. 2. 3.)
- Sub-secciones: negrita, 12pt, numeradas (1.1, 1.2, etc.)
- Cuerpo: 11pt, interlineado 1.15
- Tablas: bordes delgados, encabezado en color verde olivo (#5B7A3A)
- Footer: "Agricole — Tienda de Campo | SOP: [título] | Versión: [X.X] | Última actualización: [fecha]"
- NO incluir nombres de personas, solo títulos de puesto

Mantén todo el contenido original, solo ajusta el formato.
```

### 7. Sistema de Comentarios

- Cada comentario se registra con: usuario (título de puesto), rol, texto, fecha, nivel de aprobación.
- Los comentarios son visibles para todos los revisores de niveles superiores.
- Al rechazar, el comentario es obligatorio (debe explicar el motivo).
- Al aprobar, el comentario es opcional pero recomendado.
- Historial completo visible en el detalle del SOP.

### 8. Control de Versiones

- Versión inicial al crear: `0.1`
- Al enviar a revisión: se mantiene la versión
- Al ser aprobado por Dirección: se incrementa +0.1 (ej: 1.0 → 1.1)
- Al ser rechazado y corregido/reenviado: se puede incrementar manualmente

### 9. Notificaciones (Fase 2)

- Email al revisor del siguiente nivel cuando un SOP llega a su bandeja.
- Email al autor cuando su SOP es aprobado o rechazado.
- Resumen semanal de SOPs pendientes de revisión.

---

## Especificaciones Técnicas

### Stack Recomendado

| Componente | Tecnología |
|------------|------------|
| Frontend | React + Tailwind CSS (o Next.js) |
| Backend | Node.js con Express, o Next.js API routes |
| Base de datos | Supabase (PostgreSQL) o Firebase |
| Autenticación | Supabase Auth o Firebase Auth (con Google SSO) |
| Almacenamiento | Google Drive (enlaces), Supabase Storage para logos/assets |
| IA Formateo | API de Anthropic Claude |
| Deploy | Vercel |

### Modelo de Datos

#### Tabla: `users`

```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(100) NOT NULL,        -- "Chef Ejecutivo", "Jefa de Compras", etc.
  email VARCHAR(255) UNIQUE,
  role VARCHAR(20) NOT NULL,           -- 'area_manager', 'ops_manager', 'direction'
  department VARCHAR(100),             -- NULL para ops_manager y direction (ven todos)
  avatar VARCHAR(10),                  -- emoji o URL de imagen
  created_at TIMESTAMP DEFAULT NOW()
);
```

#### Tabla: `sops`

```sql
CREATE TABLE sops (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(500) NOT NULL,
  department VARCHAR(100) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'draft',
    -- 'draft', 'pending_area', 'pending_ops', 'pending_dir', 'approved', 'rejected'
  version VARCHAR(10) NOT NULL DEFAULT '0.1',
  drive_link TEXT,                     -- URL de Google Drive
  author_id UUID REFERENCES users(id),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

#### Tabla: `comments`

```sql
CREATE TABLE comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sop_id UUID REFERENCES sops(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id),
  text TEXT NOT NULL,
  approval_level INT NOT NULL,         -- 1, 2, o 3
  created_at TIMESTAMP DEFAULT NOW()
);
```

#### Tabla: `approvals`

```sql
CREATE TABLE approvals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sop_id UUID REFERENCES sops(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id),
  level INT NOT NULL,                  -- 1, 2, o 3
  status VARCHAR(20) NOT NULL,         -- 'approved' o 'rejected'
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(sop_id, level)               -- solo una aprobación por nivel por SOP
);
```

### API Endpoints

```
GET    /api/sops                    — Listar SOPs (con filtros por status, department)
GET    /api/sops/:id                — Detalle de un SOP con comentarios y aprobaciones
POST   /api/sops                    — Crear nuevo SOP
PATCH  /api/sops/:id                — Actualizar SOP (status, version, drive_link)
POST   /api/sops/:id/submit         — Enviar a revisión (cambia status a pending_area)
POST   /api/sops/:id/approve        — Aprobar (sube al siguiente nivel)
POST   /api/sops/:id/reject         — Rechazar (requiere comment)
POST   /api/sops/:id/comments       — Agregar comentario
POST   /api/sops/:id/format-ai      — Disparar formateo por IA (solo al aprobar nivel 3)
GET    /api/users                   — Listar usuarios
GET    /api/users/me                — Usuario actual
POST   /api/auth/login              — Login
POST   /api/auth/logout             — Logout
```

---

## Diseño Visual

### Paleta de Colores

| Uso | Color | Hex |
|-----|-------|-----|
| Primario (acciones, botones) | Verde olivo | `#5B7A3A` |
| Fondo principal | Crema suave | `#FAF8F4` |
| Texto principal | Marrón oscuro | `#2D2A26` |
| Texto secundario | Gris cálido | `#8B8578` |
| Bordes/líneas | Beige | `#E8E4DC` |
| Fondo tarjetas | Blanco | `#FFFFFF` |
| Éxito/Aprobado | Verde | `#1E7E34` sobre `#C3E6CB` |
| Error/Rechazado | Rojo | `#DC3545` sobre `#F5C6CB` |
| Warning/En revisión | Ámbar | `#856404` sobre `#FFF3CD` |
| Info/Dirección | Azul | `#004085` sobre `#CCE5FF` |
| Google Drive | Azul Google | `#4285F4` |

### Tipografía

- **Títulos / Headings**: `DM Serif Display` (serif, elegante)
- **Cuerpo / UI**: `Instrument Sans` (sans-serif, limpio, profesional)
- Importar de Google Fonts

### Logo

- Archivo: logo de Agricole con molino de viento y texto "Agricole — Tienda de Campo"
- Usar en: pantalla de login (centrado, ~80px de alto) y header del dashboard (36px de alto, junto a separador vertical y título "Manuales SOP")
- El logo ya existe como archivo PNG y debe referenciarse como asset estático

### Componentes de UI

- **Badge de estado**: pill con icono + texto, colores según status
- **Badge de rol**: pill outline con borde del color del nivel
- **Pipeline de aprobación**: 3 círculos conectados con líneas, estados con color
- **Tarjetas de SOP**: borde izquierdo de color según estado, hover con sombra
- **Modal**: overlay con blur, animación fadeUp
- **Estadísticas**: grid de 4 tarjetas con icono, número grande, etiqueta

---

## Datos Iniciales / Seed

Incluir datos de prueba para demostración:

### Usuarios

| Título | Rol | Departamento |
|--------|-----|-------------|
| Chef Ejecutivo | area_manager | Cocina del Campo |
| Jefe de Bar | area_manager | Bar y Cafetería |
| Jefe de Almacén | area_manager | Almacén |
| Jefe de Mantenimiento | area_manager | Mantenimiento |
| Jefa de Compras | area_manager | Compras |
| Jefe de Servicio | area_manager | Servicio / Piso |
| Jefe de Sistemas | area_manager | Sistemas |
| Jefe de RH | area_manager | Recursos Humanos |
| Gerente de Operaciones | ops_manager | Todos |
| Dirección General | direction | Todos |

### SOPs de ejemplo

1. "Procedimiento de Recepción de Mercancía" — Almacén — pending_area
2. "Manual de Apertura y Cierre de Cocina" — Cocina del Campo — pending_ops (aprobado nivel 1)
3. "Protocolo de Servicio en Mesa" — Servicio / Piso — pending_dir (aprobado niveles 1 y 2)
4. "Mantenimiento Preventivo de Equipos" — Mantenimiento — approved (aprobado 3 niveles)
5. "Preparación de Bebidas de Especialidad" — Bar y Cafetería — draft
6. "Control de Inventario Semanal" — Compras — rejected (rechazado en nivel 2)

---

## Fases de Desarrollo

### Fase 1 — MVP (actual)

- Login simplificado por selección de perfil
- Dashboard con lista de SOPs, filtros, estadísticas
- Detalle de SOP con pipeline visual de aprobación
- Sistema de comentarios
- Flujo completo de aprobación en 3 niveles
- Creación de nuevos SOPs con link a Google Drive
- Control de versiones básico
- Animación de "formateo por IA" (simulada)

### Fase 2 — Integración

- Autenticación real con Google SSO via Supabase Auth
- Integración con Google Drive API (listar carpetas, verificar documentos)
- Formateo real por IA usando Claude API al aprobar
- Notificaciones por email (usando Resend o SendGrid)
- Dashboard de analytics (SOPs por departamento, tiempos de aprobación)

### Fase 3 — Avanzado

- App móvil o PWA para revisión en campo
- Versionado completo con diff entre versiones
- Firma digital de aprobaciones
- Calendario de revisiones periódicas de SOPs
- Integración con Soft Rest y Mr Tienda para SOPs específicos de cada sistema
- Exportación a PDF con formato Agricole

---

## Referencia: Prototipo Funcional

Se incluye un prototipo React funcional (`agricole-sop-app.jsx`) que demuestra:

- La estructura visual completa
- El flujo de aprobación en 3 niveles
- El sistema de comentarios
- Los filtros y estadísticas
- La integración del logo de Agricole
- La animación de formateo por IA

Este prototipo sirve como **referencia visual y funcional** para el desarrollo. Todos los estilos, colores, componentes y flujos están implementados ahí y deben replicarse en la versión final con backend real.
