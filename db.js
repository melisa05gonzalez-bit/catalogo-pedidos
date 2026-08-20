const { Pool } = require('pg');

if (!process.env.DATABASE_URL) {
  console.warn('Aviso: no se definió DATABASE_URL. Configurá la cadena de conexión de Supabase en .env');
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL ? { rejectUnauthorized: false } : undefined,
});

async function init() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS pedidos (
      id SERIAL PRIMARY KEY,
      cliente_nombre TEXT,
      cliente_contacto TEXT,
      estado TEXT NOT NULL DEFAULT 'nuevo',
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);
  await pool.query(`ALTER TABLE pedidos ALTER COLUMN cliente_nombre DROP NOT NULL`);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS pedido_items (
      id SERIAL PRIMARY KEY,
      pedido_id INTEGER NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
      categoria TEXT NOT NULL,
      codigo TEXT,
      producto TEXT NOT NULL,
      imagen TEXT,
      talle TEXT NOT NULL,
      color TEXT NOT NULL,
      cantidad INTEGER NOT NULL
    )
  `);
  await pool.query(`ALTER TABLE pedido_items ADD COLUMN IF NOT EXISTS imagen TEXT`);
}

module.exports = { pool, init };
