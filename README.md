# Frame Studio

SaaS de revisión creativa para agencias, diseñadores y clientes. El flujo principal del producto es `Upload → Review → Feedback → New version → Approval`.

## Requisitos locales

- Node.js 22 o superior y npm instalados.
- Un proyecto de Supabase para conectar la aplicación.

## Preparar Supabase

1. Abrí [Supabase](https://supabase.com/dashboard) e iniciá sesión. Si todavía no tenés un proyecto, creá uno y esperá a que termine de aprovisionarse.
2. Dentro del proyecto, abrí **Connect** y copiá el **Project URL** y la **Publishable key**.
3. En la carpeta raíz de este repositorio, copiá `.env.example` y nombrá la copia `.env.local`.
4. En `.env.local`, reemplazá los valores de ejemplo:

   ```dotenv
   NEXT_PUBLIC_SUPABASE_URL=https://tu-project-ref.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_tu-clave
   ```

   Usá los valores reales que muestra Supabase. No agregues comillas ni espacios alrededor del signo `=`.
5. En una terminal abierta en la carpeta del proyecto, ejecutá `npm install` y luego `npm run dev`.
6. Abrí la dirección local que muestre Next.js (normalmente `http://localhost:3000`). Si el servidor ya estaba en ejecución cuando editaste `.env.local`, detenelo con `Ctrl+C` y ejecutá `npm run dev` otra vez.

`.env.local` está excluido de Git. No compartas ni subas sus valores. La publishable key está diseñada para usarse desde el cliente; nunca pongas una `service_role` o secret key en una variable `NEXT_PUBLIC_` ni en el navegador.

## Clientes de Supabase en el código

- `src/lib/supabase/client.ts`: cliente para componentes que se ejecutan en el navegador. Importalo solo desde componentes cliente.
- `src/lib/supabase/server.ts`: cliente asíncrono para Server Components, Route Handlers y Server Actions; usa las cookies de la solicitud actual. En Server Components no se pueden escribir cookies de respuesta. La actualización de sesión con Proxy Middleware corresponde a la implementación de Auth.
- `src/lib/supabase/env.ts`: valida las dos variables requeridas y muestra un error indicando cómo corregir la configuración si falta alguna.

## Migraciones de base de datos

El esquema, las políticas RLS y la configuración privada de Storage están versionados en `supabase/migrations/`. Las migraciones se aplican en orden; la última agrega aislamiento por Workspace y el bucket privado `frame-assets`.

Para aplicar la migracion en una base local limpia en Windows:

1. Instala y abre Docker Desktop. La primera ejecucion descarga las imagenes de Supabase.
2. Abre PowerShell en la carpeta raiz del repositorio.
3. Inicia el stack local:

   ```powershell
   npx supabase start
   ```

4. En la misma terminal, recrea **la base local** y aplica todas las migraciones:

   ```powershell
   npx supabase db reset --local
   ```

   Este comando descarta los datos de Supabase local y vuelve a aplicar las migraciones. No uses `--linked` para esta verificacion: esa opcion apunta a un proyecto remoto.
5. Confirma que la salida liste `20261101000000_create_core_domain_schema.sql` como aplicada. Tambien puedes abrir Supabase Studio local en `http://localhost:54323` y revisar las tablas de `public`.
6. Al terminar, detiene los contenedores locales con `npx supabase stop`.

Los archivos de migracion se versionan en Git. La base local de Supabase es independiente del proyecto cloud configurado en `.env.local`.

## Autenticacion y sesion

El acceso usa email y contrasena con Supabase Auth. No hay signup ni recuperacion de contrasena en la aplicacion: antes de iniciar sesion, crea el usuario desde Supabase Auth. Despues del primer login se sincroniza su Profile y se crea un Workspace con membership `owner` si todavia no tiene uno.

Para probar el flujo en local:

1. Inicia Docker Desktop y, desde la raiz del repo, inicia Supabase si no esta corriendo:

   ```powershell
   npx supabase start
   ```

2. Aplica las migraciones pendientes a la base local, sin borrar sus datos:

   ```powershell
   npx supabase migration up --local
   ```

3. Ejecuta `npx supabase status` y copia el **API URL** y la **Publishable key** locales en las variables equivalentes de `.env.local`. Reinicia Next.js despues de cambiar esas variables.
4. Abre Supabase Studio local en `http://localhost:54323`, entra a **Authentication > Users** y crea un usuario de prueba con email y contrasena.
5. Abre `http://localhost:3000/login` e inicia sesion con ese usuario. Recarga la pagina: la sesion debe seguir activa. El boton **Sign out** del pie del sidebar cierra la sesion y vuelve a `/login`.

Al terminar la prueba local, restaura en `.env.local` la URL y la publishable key de tu proyecto cloud. Esta guia valida solo el entorno local; no vincula ni modifica el proyecto cloud.

## Verificar RLS y Storage

`scripts/verify-rls.ps1` hace llamadas directas a Auth, PostgREST y Storage con dos usuarios distintos. Por seguridad, aborta si `.env.local` no apunta a `localhost`, `127.0.0.1` o `::1`.

1. Inicia Docker Desktop y aplica las migraciones pendientes en la base local:

   ```powershell
   npx supabase start
   npx supabase migration up --local
   npx supabase status
   ```

2. Pon el API URL y la Publishable key local que muestra `status` en `.env.local`.
3. En Supabase Studio local (`http://localhost:54323`), crea **dos usuarios** en **Authentication > Users** y confirma ambos emails.
4. Desde la raiz del repo, ejecuta:

   ```powershell
   .\scripts\verify-rls.ps1
   ```

5. Ingresa el email y la contrasena de cada usuario cuando el script los solicite. No imprime ni guarda los access tokens.
6. La verificacion debe mostrar `PASS` para: crear y leer el Project propio, asociar su creador, ocultar Project/Asset/versiones/annotations/comments ajenos, rechazar escrituras entre Workspaces, probar las transiciones permitidas de Project y rechazar una transición inválida, descargar el archivo propio y rechazar la descarga/overwrite ajeno.

El script deja un Project, un Asset, una Version y un objeto de prueba en la base **local**. No modifica el proyecto cloud. No uses `db reset` si queres conservar esos datos; si los descartas, recorda que ese comando borra todos los datos locales. La base debe quedar validada con policies/grants y acceso directo a la API, como recomienda la [guia oficial de RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) y la [guia de Storage Access Control](https://supabase.com/docs/guides/storage/security/access-control).

La creación de Projects asigna automáticamente el Workspace del usuario autenticado y lo agrega como miembro. El estado se cambia mediante una transición autorizada; la API no permite actualizar `projects.status` directamente.

### Verificación manual de Projects (#29)

1. Con Supabase local iniciado y las migraciones aplicadas, ejecutá `npm run dev` e iniciá sesión con el usuario A local.
2. Abrí `/projects`, elegí **New Project**, completá nombre y, si querés, descripción, categoría y fecha. Al guardar, la app debe abrir el detalle nuevo.
3. Recargá el navegador y volvé a `/projects`: el Project debe seguir en la lista con estado **ACTIVE**. Abrí el detalle también pegando su URL después de recargar.
4. Editá nombre, descripción, categoría o fecha. Guardá, recargá y comprobá tanto el detalle como la tarjeta.
5. Elegí **Complete Project**. Debe pasar a **COMPLETED**; recargá y comprobá que aparezca en el filtro **Completed**.
6. Archivá un Project activo o completado y confirmá el diálogo. Debe mostrar **ARCHIVED**, sobrevivir una recarga y aparecer en **Archived**. La UI no ofrece completar Projects archivados.
7. Cerrá sesión e iniciá con el usuario B local. El Project de A no debe aparecer. Si abrís directamente su URL, debe responder como no encontrado.
8. La prueba automatizada de API de `verify-rls.ps1` comprueba además que la API rechaza cambiar el estado directamente, permite las transiciones previstas y rechaza completar uno archivado.

El flujo real de Assets corresponde al issue #30; en esta tarea el detalle de un Project sin Assets debe mostrar su estado vacío.

## Comandos

```bash
npm run dev       # servidor local
npm run lint      # ESLint
npm run typecheck # comprobación de TypeScript
npm run build     # build de producción
```
## Capturas

**Dashboard** — proyectos activos, pendientes de revisión y actividad reciente.

<img width="2944" height="1800" alt="Dashboard" src="https://github.com/user-attachments/assets/7b9e043f-54d3-4708-a6b9-5ea9dfba9ab1" />

**Project view** — biblioteca de assets y estados de revisión.

<img width="2968" height="2444" alt="Project" src="https://github.com/user-attachments/assets/a96c1ec2-bac0-42b8-a136-1fc49aafd4bd" />

**Reviewer** — anotaciones visuales y flujo de aprobación.

<img width="3182" height="1800" alt="Reviewer" src="https://github.com/user-attachments/assets/a3ab27a2-6976-4d94-9477-fb5da1d6a1d2" />

## Autor

**Gabriel Martinez** — Frontend Developer.

- [Portfolio](https://www.gabydev.dev/)
- [GitHub](https://github.com/Gxbito)
- [LinkedIn](https://www.linkedin.com/in/gabriel-martinez-4713a629b)
