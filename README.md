# Chifa Bonsái

Sitio web con reservas y postulaciones guardadas en SQLite local o en Turso cuando se despliega.

## Ejecutar localmente

Requiere Node.js 22.5 o superior. Desde la carpeta del proyecto:

```powershell
node server.js
```

Abre `http://127.0.0.1:3000`. Si no se configuran credenciales de Turso, los datos quedan en `data/reservas.sqlite`.

## Publicar con Render y Turso

1. Sube el proyecto a un repositorio de GitHub. No subas `node_modules`, `data` ni archivos `.env`; ya están excluidos por `.gitignore`.
2. Crea una base de datos en [Turso](https://turso.tech/) y copia la URL de la base y su token de acceso.
3. En Render, crea un **Blueprint** desde el repositorio. Render detectará `render.yaml`.
4. Cuando Render solicite las variables `TURSO_DATABASE_URL` y `TURSO_AUTH_TOKEN`, pega los valores de Turso. No guardes el token en el código ni en GitHub.
5. Espera el despliegue y abre la URL que Render asigna al servicio.

La aplicación crea las tablas de reservas y postulaciones al iniciar. En Render, las solicitudes se conectan a Turso; en local, se usa el archivo SQLite.

El servicio gratuito de Render se suspende tras 15 minutos sin tráfico y puede tardar alrededor de un minuto en reactivarse. Render no recomienda su plan gratuito para producción; úsalo para pruebas o demostraciones. Los datos se conservan en Turso, no en el disco temporal de Render. Revisa los límites vigentes de [Render](https://render.com/docs/free) y [Turso](https://turso.tech/pricing).
