# TaskFlow — Control de tareas

Aplicación web progresiva (PWA) para dar seguimiento a tus tareas con una matriz de prioridades (Eisenhower), avances, evidencias y fechas límite. **Todo se guarda únicamente en tu teléfono o computadora** (localStorage del navegador). No hay cuentas, contraseñas, servidores ni suscripciones: nada de tu información sale de tu dispositivo.

## Contenido del proyecto

```
taskflow/
├── index.html              → estructura de la app
├── styles.css               → diseño visual (modo claro y oscuro)
├── app.js                   → lógica de la aplicación
├── manifest.json            → configuración para poder "instalar" la app
├── service-worker.js        → permite que funcione sin conexión
├── icons/
│   ├── icon-192.png
│   ├── icon-512.png
│   ├── icon-maskable-192.png
│   └── icon-maskable-512.png
└── README.md                 → este archivo
```

Todos los archivos deben permanecer **en la misma carpeta, con los mismos nombres**, para que la app funcione correctamente.

---

## 1. Guardar los archivos

1. Descarga todos los archivos que te compartí en una misma carpeta llamada, por ejemplo, `taskflow`.
2. Verifica que la subcarpeta `icons` con los 4 archivos `.png` esté dentro de esa misma carpeta.

---

## 2. Publicar la aplicación gratis (recomendado: GitHub Pages)

Para instalar una PWA en tu celular normalmente necesita estar servida por `https://`. La forma más sencilla y gratuita de lograrlo sin experiencia técnica es **GitHub Pages**.

### Paso a paso con GitHub Pages

1. Crea una cuenta gratuita en [github.com](https://github.com) si no tienes una.
2. Haz clic en **"New repository"** (Nuevo repositorio).
   - Nombre sugerido: `taskflow`.
   - Selecciona **Public** (Público).
   - Crea el repositorio.
3. Dentro del repositorio, haz clic en **"Add file" → "Upload files"**.
4. Arrastra los archivos `index.html`, `styles.css`, `app.js`, `manifest.json`, `service-worker.js` y la carpeta `icons` completa (con sus 4 imágenes).
5. Haz clic en **"Commit changes"** para guardar.
6. Ve a **Settings → Pages** (Ajustes → Páginas) dentro del repositorio.
7. En "Source" (Origen), selecciona la rama `main` y la carpeta `/ (root)`. Guarda.
8. Espera 1-2 minutos. GitHub te mostrará un enlace parecido a:
   `https://tu-usuario.github.io/taskflow/`
9. Abre ese enlace: ahí está tu aplicación funcionando, gratis y para siempre.

### Alternativa: Cloudflare Pages

Si prefieres otra opción también gratuita:
1. Crea una cuenta en [pages.cloudflare.com](https://pages.cloudflare.com).
2. Crea un nuevo proyecto y sube la carpeta con los archivos (opción "Direct upload" / "Subida directa", sin necesidad de usar Git).
3. Cloudflare te dará una dirección `https://tu-proyecto.pages.dev`.

Cualquiera de las dos opciones es válida; GitHub Pages es la más sencilla si nunca has publicado nada en internet.

---

## 3. Instalar la app en Android

1. Abre **Chrome** en tu teléfono Android.
2. Entra al enlace de tu app publicada (ej. `https://tu-usuario.github.io/taskflow/`).
3. Aparecerá un aviso o banner que dice **"Agregar a pantalla de inicio"** o **"Instalar app"**. Tócalo.
   - Si no aparece automáticamente, toca el menú de tres puntos (⋮) en la esquina superior derecha y selecciona **"Instalar app"** o **"Agregar a pantalla principal"**.
4. Confirma. El ícono de TaskFlow aparecerá en tu pantalla de inicio como cualquier otra app.

## 4. Instalar la app en iPhone

1. Abre **Safari** (debe ser Safari, no Chrome, para que funcione la instalación en iPhone).
2. Entra al enlace de tu app publicada.
3. Toca el botón de **Compartir** (el cuadro con una flecha hacia arriba, en la parte inferior de la pantalla).
4. Baja en el menú y toca **"Agregar a pantalla de inicio"**.
5. Confirma el nombre y toca **"Agregar"**.
6. El ícono de TaskFlow aparecerá en tu pantalla de inicio.

---

## 5. Crear y restaurar respaldos

Como los datos viven solo en tu dispositivo, es muy importante exportar respaldos con frecuencia, especialmente antes de:
- Cambiar de teléfono.
- Borrar datos de navegación o caché del navegador.
- Reinstalar la app.

**Para exportar un respaldo:**
1. Abre TaskFlow → ve a **Ajustes**.
2. Toca **"Exportar respaldo (JSON)"**.
3. Se descargará un archivo como `taskflow-respaldo-2026-08-12.json`. Guárdalo en un lugar seguro (correo, Google Drive, iCloud, etc.).

**Para restaurar un respaldo:**
1. Abre TaskFlow → ve a **Ajustes**.
2. Toca **"Importar respaldo (JSON)"** y selecciona el archivo `.json` guardado.
3. Confirma cuando la app te pregunte, ya que esto **reemplaza** las tareas actuales por las del respaldo.

---

## 6. Actualizar la app en el futuro

Si más adelante quieres cambiar algo del código:

1. Modifica los archivos necesarios.
2. Vuelve a subirlos a tu repositorio de GitHub (o proyecto de Cloudflare Pages), reemplazando los anteriores.
3. En tu teléfono, abre la app instalada y ciérrala completamente; al volver a abrirla, el "service worker" detectará la nueva versión y la actualizará automáticamente (puede tardar unos segundos o requerir abrir la app dos veces).
4. Si no ves los cambios, puedes desinstalar y volver a instalar la app desde el enlace.

---

## Notas y limitaciones importantes

- **Los datos son locales.** Si borras los datos de navegación/caché de tu navegador o desinstalas la app sin haber exportado un respaldo, la información se perderá de forma permanente. Exporta respaldos periódicamente.
- La app funciona sin conexión **después de haberla abierto al menos una vez con internet**, para que el service worker guarde los archivos necesarios en caché.
- No se generaron iconos mediante conversión de SVG con herramientas de línea de comandos como `rsvg-convert` (no estaba disponible en este entorno); en su lugar, los 4 archivos `.png` en `icons/` fueron generados directamente en formato PNG y ya están listos para usarse, sin ningún paso adicional de tu parte.
- Esta es la app completa y funcional (no una demostración): crear, editar, eliminar, filtrar, buscar, ordenar, exportar e importar tareas están implementados y probados en el código.
