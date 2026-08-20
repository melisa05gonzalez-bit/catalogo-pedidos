const express = require('express');
const router = express.Router();
const ExcelJS = require('exceljs');
const { pool } = require('../db');
const requireAdmin = require('../middleware/adminAuth');

const CATEGORIAS = ['REMERAS ADULTOS', 'REMERAS NIÑOS', 'COCINA', 'PRESIDIO', 'BEBES', 'PERROS'];

router.use(requireAdmin);

// GET /api/admin/check - valida la contraseña (usado para el login del panel)
router.get('/check', (req, res) => {
  res.json({ ok: true });
});

/* ---------------- Pedidos recibidos ---------------- */

// GET /api/admin/pedidos - lista de pedidos con totales
router.get('/pedidos', async (req, res, next) => {
  try {
    const { rows } = await pool.query(`
      SELECT p.id, p.cliente_nombre, p.cliente_contacto, p.estado, p.created_at,
             COALESCE(SUM(i.cantidad), 0)::int AS total_cantidad,
             COUNT(i.id)::int AS total_items
      FROM pedidos p
      LEFT JOIN pedido_items i ON i.pedido_id = p.id
      GROUP BY p.id
      ORDER BY p.created_at DESC
    `);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/pedidos/:id - detalle de un pedido con sus items
router.get('/pedidos/:id', async (req, res, next) => {
  try {
    const pedidoResult = await pool.query('SELECT * FROM pedidos WHERE id = $1', [req.params.id]);
    if (pedidoResult.rows.length === 0) return res.status(404).json({ error: 'No encontrado' });
    const itemsResult = await pool.query(
      'SELECT * FROM pedido_items WHERE pedido_id = $1 ORDER BY categoria, id',
      [req.params.id]
    );
    res.json({ ...pedidoResult.rows[0], items: itemsResult.rows });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/admin/pedidos/:id - eliminar un pedido
router.delete('/pedidos/:id', async (req, res, next) => {
  try {
    const { rowCount } = await pool.query('DELETE FROM pedidos WHERE id = $1', [req.params.id]);
    if (rowCount === 0) return res.status(404).json({ error: 'No encontrado' });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

// PATCH /api/admin/pedidos/:id - actualizar estado (nuevo / atendido)
router.patch('/pedidos/:id', async (req, res, next) => {
  try {
    const { estado } = req.body;
    if (!['nuevo', 'atendido'].includes(estado)) {
      return res.status(400).json({ error: 'estado inválido' });
    }
    const { rows } = await pool.query(
      'UPDATE pedidos SET estado = $1 WHERE id = $2 RETURNING *',
      [estado, req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'No encontrado' });
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/export/excel - exportar todos los pedidos, una pestaña por categoría
router.get('/export/excel', async (req, res, next) => {
  try {
    const { rows } = await pool.query(`
      SELECT p.id AS pedido_id, p.created_at,
             i.categoria, i.codigo, i.producto, i.imagen, i.talle, i.color, i.cantidad
      FROM pedidos p
      JOIN pedido_items i ON i.pedido_id = p.id
      ORDER BY i.categoria, p.created_at DESC, p.id, i.id
    `);

    const porCategoria = CATEGORIAS.map((categoria) => ({
      categoria,
      filas: rows.filter((r) => r.categoria === categoria),
    })).filter((c) => c.filas.length > 0);

    const workbook = new ExcelJS.Workbook();

    const resumenSheet = workbook.addWorksheet('Resumen');
    resumenSheet.columns = [
      { header: 'Categoría', key: 'categoria', width: 24 },
      { header: 'Cantidad total', key: 'total', width: 16 },
    ];
    resumenSheet.getRow(1).font = { bold: true };
    resumenSheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE5E7EB' } };

    if (porCategoria.length === 0) {
      resumenSheet.addRow({ categoria: 'Todavía no hay pedidos.', total: '' });
    } else {
      let granTotal = 0;
      porCategoria.forEach(({ categoria, filas }) => {
        const total = filas.reduce((s, r) => s + r.cantidad, 0);
        granTotal += total;
        resumenSheet.addRow({ categoria, total });
      });
      const granTotalRow = resumenSheet.addRow({ categoria: 'TOTAL GENERAL', total: granTotal });
      granTotalRow.font = { bold: true };
      granTotalRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFECFDF5' } };
    }

    porCategoria.forEach(({ categoria, filas }) => {
      const sheet = workbook.addWorksheet(categoria.substring(0, 31));
      sheet.columns = [
        { header: 'N° Pedido', key: 'pedido_id', width: 10 },
        { header: 'Fecha', key: 'created_at', width: 20 },
        { header: 'Código', key: 'codigo', width: 12 },
        { header: 'Producto', key: 'producto', width: 28 },
        { header: 'Imagen', key: 'imagen_col', width: 12 },
        { header: 'Talle', key: 'talle', width: 10 },
        { header: 'Color', key: 'color', width: 14 },
        { header: 'Cantidad', key: 'cantidad', width: 10 },
      ];
      sheet.getRow(1).font = { bold: true };
      sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE5E7EB' } };

      filas.forEach((r) => {
        const row = sheet.addRow({
          pedido_id: r.pedido_id,
          created_at: r.created_at,
          codigo: r.codigo,
          producto: r.producto,
          talle: r.talle,
          color: r.color,
          cantidad: r.cantidad,
        });
        row.height = 46;

        if (r.imagen && /^data:image\/(\w+);base64,/.test(r.imagen)) {
          try {
            const ext = r.imagen.match(/^data:image\/(\w+);base64,/)[1].replace('jpg', 'jpeg');
            const imgId = workbook.addImage({ base64: r.imagen, extension: ext });
            sheet.addImage(imgId, {
              tl: { col: 4.1, row: row.number - 1 + 0.05 },
              ext: { width: 50, height: 50 },
            });
          } catch (e) {
            // imagen inválida, se omite sin interrumpir la exportación
          }
        }
      });

      const totalRow = sheet.addRow({ producto: 'TOTAL', cantidad: filas.reduce((s, r) => s + r.cantidad, 0) });
      totalRow.font = { bold: true };
    });

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader('Content-Disposition', 'attachment; filename="pedidos.xlsx"');
    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    next(err);
  }
});

module.exports = router;
