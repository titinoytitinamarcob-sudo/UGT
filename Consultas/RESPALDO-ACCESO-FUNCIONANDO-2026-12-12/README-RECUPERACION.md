# RESPALDO — ACCESO FUNCIONAL UGT CONSULTAS
Fecha: 12-12-2026
Rama: pwa-consultas

Este directorio conserva una copia exacta de los archivos de la bandeja en el punto en que el acceso quedó funcionando y se publicó en Vercel.

## Archivos guardados
- recibidas.html — carga recibidas.js con la versión consultas-acceso-20261212-2.
- recibidas.js — petición POST /login con Content-Type: text/plain, cuerpo JSON y timeout de 12 segundos.
- config.js — configuración de la dirección del Worker.
- styles.css — estilos de la bandeja y pantalla de acceso.

## Cómo recuperar este punto
Si una modificación futura rompe el acceso, copia estos cuatro archivos de este directorio de respaldo a la carpeta Consultas/ (sustituyendo los archivos actuales). No copies el directorio de respaldo entero dentro de la aplicación ni cambies la configuración del Worker.

## Verificación del punto
El Worker respondió a una prueba de diagnóstico con HTTP 401 ante una contraseña de prueba deliberadamente incorrecta (respuesta esperada), en aproximadamente 0,124 segundos. La web de pruebas se desplegó correctamente en Vercel desde la rama pwa-consultas.

Este respaldo es una copia de los archivos de la aplicación; no contiene contraseñas, secretos de Cloudflare ni datos de consultas.
