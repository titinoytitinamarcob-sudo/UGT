# UGT FeSMC Sevilla — Canal de consultas

## Qué contiene
- `index.html`: formulario público (destinatario único, categoría y consulta).
- `activar.html`: activación de Push de cada delegado mediante código privado.
- `cloudflare-worker.js`: API de notificaciones y bandeja común de consultas, con almacenamiento en Cloudflare D1.\n- `recibidas.html` y `recibidas.js`: bandeja común para consultar, copiar y eliminar consultas resueltas.\n- `recibidas-schema.sql`: estructura de la tabla D1.
- `config.js`: URL del Worker, App ID de OneSignal y URL pública.
- `OneSignalSDKWorker.js`: service worker de OneSignal v16.
- `assets/`: icono y recortes de las ocho fotos del cartel facilitado.

## Importante antes de publicar
Este paquete es una primera versión de código, NO está conectado ni listo para recibir consultas reales. Faltan credenciales y despliegue.

### 1. Publicar en GitHub Pages
Sube el contenido de esta carpeta a `UGT/Consultas/` en la rama `main`.
En GitHub: Settings → Pages → Deploy from a branch → `main` → `/ (root)` de la carpeta configurada para Pages.
Comprueba que la URL final coincide con `publicSiteUrl` de `config.js`.

### 2. Crear OneSignal
Crea una aplicación Web Push en OneSignal para la URL exacta de GitHub Pages.
Usa el SDK web v16. Copia el App ID a `config.js`.
Configura el service worker en la raíz de la ruta publicada. El archivo incluido importa el SDK oficial v16.

### 3. Desplegar Cloudflare Worker
Crea un Worker y pega `cloudflare-worker.js`.
Configura variables:
- `ALLOWED_ORIGIN`: `https://titinoytitinamarcob-sudo.github.io` (origen exacto, sin ruta ni barra final).
- `PUBLIC_SITE_URL`: URL completa de la página `Consultas`.
- `ONESIGNAL_APP_ID`: App ID de OneSignal.
Añade como secretos:
- `ONESIGNAL_REST_API_KEY`: REST API Key de OneSignal (NUNCA en GitHub ni en `config.js`).
- `CODE_TOSCANO`, `CODE_RUMY`, `CODE_NENO`, `CODE_JOSE`, `CODE_BINETA`, `CODE_MARCELO`, `CODE_JUANMA`, `CODE_RAFA`: códigos privados, largos y distintos, que entregarás individualmente a cada delegado.

### 4. Completar `config.js`
Cambia `workerUrl` por la URL `https://...workers.dev` de tu Worker y `oneSignalAppId` por el App ID.

### 5. Activación individual
Cada delegado abre `activar.html` desde su móvil, selecciona su nombre e introduce su código privado. Primero pulsa «Comprobar código»; cuando sea validado, pulsa «Permitir notificaciones» para que el navegador solicite el permiso y OneSignal registre el dispositivo. Si el navegador ya tiene bloqueados los avisos, deberá permitirlos desde los ajustes del sitio y volver a intentarlo.
En iPhone, debe añadir primero la web a la pantalla de inicio y abrirla desde ese icono antes de solicitar Push. Usa HTTPS. El SDK está configurado para la ruta de proyecto `/UGT/Consultas/` de GitHub Pages.

### 6. Pruebas obligatorias de distribución
La distribución configurada en `cloudflare-worker.js` debe respetar exactamente esta tabla:

| Destinatario elegido | Deben recibir Push |
|---|---|
| TOSCANO | Toscano y Neno |
| RUMY | Rumy y Neno |
| NENO | Solo Neno |
| JOSE, BINETA, MARCELO, JUANMA o RAFA | Toscano, Rumy y Neno |

Comprobaciones:
- En una consulta dirigida a Toscano, Neno recibe su copia y Rumy no recibe nada.
- En una consulta dirigida a Rumy, Neno recibe su copia y Toscano no recibe nada.
- En una consulta dirigida a Neno, solo Neno recibe la notificación.
- Para cualquiera de los otros cinco delegados, reciben notificación Toscano, Rumy y Neno; el delegado elegido no recibe una notificación directa.
- El texto de cada Push debe indicar el destinatario original elegido en el formulario.
- Comprobar cada caso con dispositivos/suscripciones de prueba antes de abrir el formulario al público.
- No anunciar el formulario hasta superar todas las pruebas.

## Privacidad y límites
- Las consultas se guardan en Cloudflare D1 hasta que un delegado pulsa «Resuelta» y confirma su eliminación.
- OneSignal procesa el contenido de la notificación; revisa sus condiciones, retención y tratamiento antes de usarlo con consultas sindicales.
- El texto de la consulta aparece en la notificación Push y puede verse en la pantalla bloqueada. Para consultas sensibles, considera sustituir el contenido por un aviso genérico.
- Los códigos de activación no deben compartirse en grupos ni publicarse.
- Los números de teléfono del cartel no se muestran en la web pública ni se usan para Push.
- No existe fallback por SMS, correo ni WhatsApp.
- Los Push dependen de permisos del usuario, compatibilidad del navegador, conexión y configuración del dispositivo; no se puede garantizar la entrega.
- Este sistema no sustituye un análisis RGPD ni la información de privacidad que UGT deba facilitar.

## Nota sobre el flujo de activación
La página de activación devuelve un ID externo después de validar un código privado en el Worker. OneSignal gestiona los dispositivos/suscripciones; no se guarda una base de datos propia de consultas.

## Interacción visual añadida
Al elegir delegado, las otras tarjetas hacen tres giros y salen en distintas direcciones; el delegado elegido queda destacado en una tarjeta grande. Después se habilita el tipo de consulta y, al elegirlo, aparece el campo para redactar la pregunta.


## 7. Activar la bandeja común de consultas (Cloudflare D1)

La página pública de la bandeja está en `recibidas.html`. No se crea una página HTML por consulta: cada notificación abre esa página con el identificador de la consulta correspondiente.

Antes de que funcione, hay que crear y enlazar la base de datos D1:

1. En Cloudflare, abre **Workers & Pages → D1 SQL Database** y crea una base de datos llamada `ugt-consultas-db`.
2. Abre la base de datos, entra en **Console** y ejecuta el contenido completo de `recibidas-schema.sql`.
3. Abre el Worker `ugt-consultas`, entra en **Settings → Bindings → Add → D1 database**.
4. Usa exactamente `DB` como variable/binding name y selecciona `ugt-consultas-db`.
5. Guarda el binding y vuelve a desplegar el Worker actualizado desde `cloudflare-worker.js`.

El Worker necesita también las variables y secretos de OneSignal que ya estaban configurados. La nueva bandeja utiliza los endpoints `/list`, `/get` y `/resolve`; el envío guarda la consulta y dirige el Push a `recibidas.html?id=...`.

**Acceso abierto:** tal como se ha solicitado, no hay contraseñas ni permisos individuales. Cualquier persona que conozca o encuentre la URL de `recibidas.html` podrá ver las consultas y eliminarlas. El botón «Resuelta» pide confirmación y después borra el registro de D1; no hay papelera ni recuperación desde la aplicación.

## 8. Activar los archivos adjuntos (Cloudflare R2)

El formulario permite adjuntar hasta 5 archivos por consulta, con un máximo de 10 MB por archivo y 25 MB en total. Formatos admitidos: PDF, JPG/JPEG, PNG, WebP, TXT, DOC/DOCX y XLS/XLSX.

1. En **Workers & Pages → ugt-consultas → Settings → Bindings**, añade un binding de tipo **R2 bucket**.
2. Como variable/binding name escribe exactamente `FILES`.
3. Selecciona el bucket `ugt-consultas-archivos` y guarda.
4. Abre la base de datos D1 `ugt-consultas-db` y ejecuta el contenido completo de `adjuntos-schema.sql` en la consola SQL. No vuelvas a ejecutar ni sustituyas el esquema anterior: este archivo solo crea la tabla adicional de metadatos.
5. Despliega el Worker actualizado de esta rama después de añadir el binding y la tabla.

Los archivos se guardan en el bucket privado y se descargan a través del Worker. La bandeja conserva el acceso abierto solicitado: cualquier persona que conozca su URL podrá ver las consultas y descargar sus adjuntos. Al marcar una consulta como resuelta se eliminan sus metadatos y los objetos correspondientes de R2.

**Importante:** no publiques el formulario actualizado hasta completar el binding, ejecutar la migración D1 y probar el envío, la descarga y la eliminación de una consulta de prueba.



## 9. Mensajes de audio en las consultas

El formulario permite grabar un mensaje de voz opcional de hasta 3 minutos, escucharlo antes de enviarlo, borrarlo o repetirlo. La consulta puede contener texto, audio o ambos.

- La grabación utiliza el micrófono del navegador mediante MediaRecorder y selecciona un formato compatible con el dispositivo (M4A/MP4, WebM u OGG).
- El audio se envía al mismo endpoint `/send` y se guarda en el bucket R2 enlazado al Worker mediante el binding `FILES`, usando la tabla existente `consultation_attachments` de D1. No requiere una tabla ni un bucket nuevos.
- Límite del audio: 10 MB. Los adjuntos habituales conservan sus límites actuales.
- En la bandeja protegida, el delegado puede pulsar «Escuchar audio». El archivo se recupera mediante el endpoint protegido `/file`, autenticado con la clave del equipo.
- Para activar la función en producción, despliega la nueva versión de `cloudflare-worker.js` en el Worker `ugt-consultas`. Conserva los bindings existentes `DB` y `FILES`, así como las variables y secretos actuales. No hay que ejecutar una migración D1 adicional.
- Antes de anunciar la función, realiza una consulta de prueba desde Android y otra desde iPhone: una solo con audio y otra con texto más audio. Comprueba reproducción desde la bandeja y eliminación al marcar como resuelta.
