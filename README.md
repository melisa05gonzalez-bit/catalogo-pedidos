# Catálogo de Pedidos

App instalable (PWA) para que tus clientes armen su pedido por talle y color sin usar
Excel, organizados por categoría (Remeras adultos, Remeras niños, Cocina, Presidio,
Bebés, Perros), con fotos por producto. Vos ves los pedidos y los exportás a Excel
(una pestaña por categoría, con las fotos incrustadas) desde un panel protegido por
contraseña en `/admin`.

## Estructura

```
catalogo-pedidos/
├── server.js              Servidor Express (sirve la API y la app ya compilada)
├── db.js                  Conexión a PostgreSQL (Supabase) y creación de tablas
├── routes/
│   ├── pedidos.js         Un cliente envía su pedido (sin login)
│   └── admin.js           Ver pedidos, cambiar estado, exportar a Excel (con contraseña)
├── middleware/adminAuth.js
├── src/                   Frontend (React + Vite)
└── public/icons/          Íconos de la PWA
```

## Puesta en marcha (resumen)

Esta app necesita dos servicios gratuitos para tener un link público de verdad:

1. **Supabase** — la base de datos (PostgreSQL), para que ningún pedido se pierda.
2. **Render** — donde vive la app (el servidor), con un link público tipo
   `https://tu-negocio.onrender.com`.

### 1. Crear la base de datos en Supabase

1. Andá a **https://supabase.com** y creá una cuenta gratis (con GitHub o email).
2. "New Project" → elegí un nombre y una contraseña para la base (guardala, la vas
   a necesitar).
3. Esperá a que el proyecto termine de crearse (1-2 minutos).
4. Andá a **Project Settings → Database → Connection string** y copiá la que dice
   **URI** (modo "Session" o "Transaction", cualquiera sirve). Va a tener esta pinta:
   ```
   postgresql://postgres:[TU-PASSWORD]@db.xxxxxxxxxxxx.supabase.co:5432/postgres
   ```
   Reemplazá `[TU-PASSWORD]` por la contraseña que pusiste en el paso 2.

Guardá esa URL — es tu `DATABASE_URL`.

### 2. Subir el código a GitHub

Render despliega desde un repositorio de GitHub.

1. Si no tenés cuenta, creála gratis en **https://github.com**.
2. Creá un repositorio nuevo (botón verde "New"), por ejemplo `catalogo-pedidos`,
   dejalo **privado** si querés.
3. En la página del repo recién creado, click en **"uploading an existing file"**
   (o "Add file → Upload files").
4. Arrastrá **todo el contenido** de la carpeta `catalogo-pedidos` de tu PC (los
   archivos y subcarpetas: `server.js`, `db.js`, `routes/`, `src/`, `public/`, etc.)
   — no arrastres `node_modules` si existiera, ni `.env`.
5. "Commit changes".

### 3. Desplegar en Render

1. Creá una cuenta gratis en **https://render.com** (podés entrar con tu cuenta de
   GitHub, así los conecta automáticamente).
2. **New → Web Service**.
3. Elegí el repositorio `catalogo-pedidos` que acabás de subir.
4. Completá:
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start`
   - **Instance Type**: Free
5. En **Environment Variables**, agregá:
   - `DATABASE_URL` = la cadena que copiaste de Supabase
   - `ADMIN_PASSWORD` = la contraseña que quieras usar para entrar a `/admin`
6. **Create Web Service**. Esperá unos minutos mientras compila y arranca.

Cuando termine, Render te va a dar un link como:

```
https://catalogo-pedidos-xxxx.onrender.com
```

Ese es el link que le mandás a tus clientes. El panel para vos está en
`https://catalogo-pedidos-xxxx.onrender.com/admin`.

## Importante: el plan gratis de Render "duerme"

Si nadie entra durante un rato, el servidor se apaga solo para ahorrar recursos.
La primera vez que alguien abre el link después de eso, puede tardar 30-50 segundos
en cargar (se está "despertando"). Después de esa primera carga, va normal. Si esto
te resulta molesto más adelante, se puede pasar a un plan pago (~USD 7/mes) para que
nunca se duerma.

## Instalar la app en el celular (PWA)

Una vez que tengas el link andando: abrilo en Chrome (Android) o Safari (iPhone) y
usá la opción **"Agregar a pantalla de inicio"** del menú del navegador. Va a quedar
como un ícono más, igual que cualquier app instalada.

## Desarrollo local (opcional, requiere Node.js)

```bash
npm install
npm run build
npm run server
```

Abrí `http://localhost:4000`. Necesitás un archivo `.env` (copiá `.env.example`) con
tu `DATABASE_URL` y `ADMIN_PASSWORD` para que funcione.
