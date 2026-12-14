# Punto de seguridad funcional — 14/12/2026

## Estado protegido

Este punto conserva el código del repositorio UGT exactamente en el commit:

- Rama de origen: `main`
- Commit base: `4b2e98b614d0fca90e6a30e59d820dc83fe40c23`
- Mensaje: `Narrow inbox PWA scope to received consultations (#23)`
- Rama de seguridad: `punto-seguridad-funcional-2026-12-14`

La rama se ha creado directamente desde ese commit, sin modificar los archivos de aplicación ni desplegar cambios.

## Pruebas funcionales confirmadas por el usuario en este punto

El usuario confirma que el sistema funciona y que:
- El formulario permite enviar consultas.
- Las consultas se guardan y aparecen en la bandeja de recibidas.
- La bandeja se abre desde su aplicación PWA instalada.
- Las notificaciones de OneSignal llegan con sonido.
- Android muestra el aviso emergente.
- Al tocar la notificación, se abre la aplicación instalada de Consultas recibidas, sin derivar a una pestaña normal de Chrome.

Estas pruebas son la validación funcional comunicada por el usuario; no constituyen una auditoría independiente de todos los servicios.

## Configuración identificada en el código protegido

- Worker Cloudflare: `ugt-consultas`
- Archivo de configuración Wrangler: `wrangler.jsonc`
- Worker: `Consultas/cloudflare-worker.js`
- Binding D1: `DB`
- Base D1: `ugt-consultas-db`
- Binding R2: `FILES`
- Bucket R2: `ugt-consultas-archivos`
- Configuración web pública: `Consultas/config.js`
- OneSignal App ID usado por el frontend: `77b0c5eb-2f5a-449b-9f66-8d3a9b4fcd4c` (app «Ugt App»)
- Manifiesto de la bandeja: `Consultas/recibidas.webmanifest`
- Alcance específico de la PWA de recibidas: `./recibidas.html`
- El manifiesto de recibidas conserva `start_url: ./recibidas.html` y `launch_handler.client_mode: navigate-existing`.

## Instrucciones de recuperación del código

Para recuperar exactamente este estado de archivos, usar la rama:

`punto-seguridad-funcional-2026-12-14`

o el commit base:

`4b2e98b614d0fca90e6a30e59d820dc83fe40c23`

No se debe hacer un despliegue o rollback de servicios externos únicamente por restaurar esta rama; primero hay que comprobar las versiones y los datos activos.

## Alcance y límites importantes de este respaldo

Este punto es un respaldo íntegro del **código Git del repositorio en ese commit** y una ficha de referencia del estado funcional confirmado.

No es todavía una copia física completa de todos los servicios externos. En esta operación no se han exportado ni duplicado:
- Datos de la base Cloudflare D1.
- Objetos y adjuntos almacenados en Cloudflare R2.
- Valores secretos de Cloudflare Workers (por ejemplo, claves API, contraseñas y códigos de activación).
- Configuración interna/credenciales de OneSignal ni tokens de dispositivos.
- Copias de seguridad nativas o snapshots de Cloudflare.

No se han cambiado ni rotado secretos, no se ha modificado D1/R2, no se ha alterado OneSignal y no se ha desplegado ningún Worker. Los secretos no se incluyen en Git.

**Regla de seguridad:** conservar este punto intacto. Cualquier trabajo futuro debe hacerse en otra rama y no sobreescribir esta referencia. Antes de poder llamarlo respaldo integral de infraestructura, habrá que realizar por separado exportaciones verificadas de D1 y R2 y documentar de forma segura la configuración externa y los secretos mediante el mecanismo seguro de cada proveedor.
