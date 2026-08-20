const express = require('express');
const router = express.Router();
const { pool } = require('../db');

const CATEGORIAS = ['REMERAS ADULTOS', 'REMERAS NIÑOS', 'COCINA', 'PRESIDIO', 'BEBES', 'PERROS'];

function isValidItems(items) {
  if (!Array.isArray(items) || items.length === 0) return false;
  return items.every(
    (it) =>
      it &&
      CATEGORIAS.includes(it.categoria) &&
      String(it.producto || '').trim() !== '' &&
      String(it.talle || '').trim() !== '' &&
      String(it.color || '').trim() !== '' &&
      Number.isFinite(Number(it.cantidad)) &&
      Number(it.cantidad) > 0
  );
}

// POST /api/pedidos - un cliente envía su pedido (sin login, sin datos personales)
router.post('/', async (req, res, next) => {
  const client = await pool.connect();
  try {
    const { items } = req.body;

    if (!isValidItems(items)) {
      return res.status(400).json({ error: 'El pedido debe tener al menos un producto con categoría, talle, color y cantidad válidos' });
    }

    await client.query('BEGIN');

    const pedidoResult = await client.query(
      'INSERT INTO pedidos DEFAULT VALUES RETURNING id, created_at'
    );
    const pedidoId = pedidoResult.rows[0].id;

    for (const it of items) {
      await client.query(
        `INSERT INTO pedido_items (pedido_id, categoria, codigo, producto, imagen, talle, color, cantidad)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          pedidoId,
          it.categoria,
          it.codigo || '',
          String(it.producto).trim(),
          it.imagen || '',
          String(it.talle).trim(),
          String(it.color).trim(),
          Math.round(Number(it.cantidad)),
        ]
      );
    }

    await client.query('COMMIT');
    res.status(201).json({ id: pedidoId, created_at: pedidoResult.rows[0].created_at });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
});

module.exports = router;
