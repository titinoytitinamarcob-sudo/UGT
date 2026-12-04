# UGT FeSMC Sevilla — Canal de consultas

## Qué contiene
- `index.html`: formulario público (destinatario único, categoría y consulta).
- `activar.html`: activación de Push de cada delegado mediante código privado.
- `cloudflare-worker.js`: distribuidor seguro; no escribe las consultas en una base de datos.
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
- El Worker no guarda las preguntas ni crea un historial. Recibe el texto y lo transmite a OneSignal.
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
