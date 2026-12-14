# Punto de restauración — UGT Consultas
Fecha: 2026-12-14

## Estado funcional verificado por el usuario
- Acceso a Consultas recibidas: funciona.
- Envío de consultas: funciona.
- Lectura/recepción en bandeja: funciona.
- Notificaciones OneSignal: llegan y suenan.
- Incidencia pendiente: el aviso emergente en primer plano no aparece.

## Código
- Repositorio: titinoytitinamarcob-sudo/UGT
- Commit base del punto de restauración: 13c8cac8556a345535fe606887917f1e20c3a511
- Rama de restauración: respaldo-integral-funcional-2026-12-14
- Commit de configuración: Restore D1 and R2 bindings for UGT consultations Worker
- Worker source: Consultas/cloudflare-worker.js
- Configuración Wrangler de raíz: wrangler.jsonc
- Se conserva keep_vars: true.

## Cloudflare — inventario conocido
- Worker: ugt-consultas (Production)
- URL: https://ugt-consultas.titinoytitina-marcob.workers.dev
- Versión desplegada al crear este punto: 46edf4d4
- Commit desplegado: 13c8cac8556a345535fe606887917f1e20c3a511
- D1 binding: DB
- D1 database: ugt-consultas-db
- D1 database_id: a60d906f-4166-4b06-b27a-074d4b2f2462
- R2 binding: FILES
- R2 bucket: ugt-consultas-archivos
- Secretos/variables que deben conservarse: INBOX_PASSWORD, ONESIGNAL_REST_API_KEY, ALLOWED_ORIGIN y PUBLIC_SITE_URL (si están definidos en el entorno).
- No se incluyen valores secretos.

## OneSignal — inventario conocido
- App ID: 77b0c5eb-2f5a-449b-9f66-8d3a9b4fcd4c
- Envío de notificaciones y sonido comprobados por el usuario.
- No se incluyen claves REST, credenciales de plataforma ni tokens de dispositivos.

## Límite importante de este punto
Esta rama conserva el código del repositorio en el commit indicado y documenta la configuración externa conocida. No es una copia física/exportación de:
- los datos de la base D1;
- los objetos y adjuntos almacenados en R2;
- los secretos y variables configurados en Cloudflare;
- las credenciales/configuración interna de OneSignal ni los tokens de dispositivos.

Esos recursos viven fuera de GitHub y no se han exportado ni modificado. Para un respaldo verdaderamente integral deben generarse copias desde los paneles/API de Cloudflare y OneSignal y guardarse en un almacenamiento privado y seguro. No restaurar secretos desde este documento: solo sirve como inventario y referencia del estado funcional.
