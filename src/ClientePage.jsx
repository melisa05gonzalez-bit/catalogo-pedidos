import { useMemo, useState } from 'react';
import { submitPedido } from './api';
import { CATEGORIAS } from './categorias';
import { resizeImageFile } from './imageUtils';

const emptyForm = { codigo: '', producto: '', imagen: '', talle: '', color: '', cantidad: '' };

function ItemForm({ categoria, onAdd }) {
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');

  async function handleImageChange(e) {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const dataUrl = await resizeImageFile(file);
      setForm((f) => ({ ...f, imagen: dataUrl }));
    } catch (err) {
      setError(err.message);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!form.producto.trim()) return setError('Ingresá el nombre del producto.');
    if (!form.talle.trim()) return setError('Ingresá el talle.');
    if (!form.color.trim()) return setError('Ingresá el color.');
    const cantidad = Number(form.cantidad);
    if (!cantidad || cantidad < 1) return setError('Ingresá una cantidad válida.');

    onAdd({
      categoria,
      codigo: form.codigo.trim(),
      producto: form.producto.trim(),
      imagen: form.imagen,
      talle: form.talle.trim(),
      color: form.color.trim(),
      cantidad,
    });
    setForm(emptyForm);
  }

  return (
    <form className="item-form" onSubmit={handleSubmit}>
      {error && <div className="modal-msg err">{error}</div>}
      <div className="item-form-grid">
        <input
          placeholder="Código (opcional)"
          value={form.codigo}
          onChange={(e) => setForm({ ...form, codigo: e.target.value })}
        />
        <input
          placeholder="Producto *"
          value={form.producto}
          onChange={(e) => setForm({ ...form, producto: e.target.value })}
        />
        <input
          placeholder="Talle *"
          value={form.talle}
          onChange={(e) => setForm({ ...form, talle: e.target.value })}
        />
        <input
          placeholder="Color *"
          value={form.color}
          onChange={(e) => setForm({ ...form, color: e.target.value })}
        />
        <input
          type="number"
          min="1"
          placeholder="Cantidad *"
          value={form.cantidad}
          onChange={(e) => setForm({ ...form, cantidad: e.target.value })}
        />
      </div>

      <div className="image-input-row">
        <label className="btn-plain small file-btn">
          📷 Sacar foto
          <input type="file" accept="image/*" capture="environment" onChange={handleImageChange} />
        </label>
        <label className="btn-plain small file-btn">
          🖼 Elegir imagen
          <input type="file" accept="image/*" onChange={handleImageChange} />
        </label>
        {form.imagen && <img src={form.imagen} alt="Vista previa" className="item-form-preview" />}
      </div>

      <button type="submit" className="btn secondary full-width" style={{ marginTop: 10 }}>
        Agregar a {categoria}
      </button>
    </form>
  );
}

function cartKey(item, index) {
  return `${item.categoria}-${item.codigo}-${item.producto}-${item.talle}-${item.color}-${index}`;
}

function ClientePage() {
  const [activeCategoria, setActiveCategoria] = useState(CATEGORIAS[0]);
  const [cart, setCart] = useState([]);
  const [showResumen, setShowResumen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [done, setDone] = useState(false);

  function addItem(item) {
    setCart((prev) => [...prev, item]);
  }

  function removeItem(index) {
    setCart((prev) => prev.filter((_, i) => i !== index));
  }

  const itemsCategoriaActiva = useMemo(
    () => cart.map((item, index) => ({ item, index })).filter(({ item }) => item.categoria === activeCategoria),
    [cart, activeCategoria]
  );

  const totalGeneral = useMemo(() => cart.reduce((sum, i) => sum + (Number(i.cantidad) || 0), 0), [cart]);

  const gruposResumen = useMemo(() => {
    return CATEGORIAS.map((categoria) => ({
      categoria,
      items: cart.map((item, index) => ({ item, index })).filter(({ item }) => item.categoria === categoria),
    })).filter((g) => g.items.length > 0);
  }, [cart]);

  async function handleEnviar() {
    setSubmitError('');
    if (cart.length === 0) {
      setSubmitError('Agregá al menos un producto antes de enviar.');
      return;
    }
    setSubmitting(true);
    try {
      await submitPedido({ items: cart });
      setDone(true);
      setCart([]);
      setShowResumen(false);
    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (done) {
    return (
      <div className="container center-screen">
        <div className="confirm-box">
          <div className="confirm-check">✓</div>
          <h1>¡Pedido enviado!</h1>
          <p>Recibimos tu pedido. Nos pondremos en contacto para confirmarlo.</p>
          <button className="btn secondary" onClick={() => setDone(false)}>
            Hacer otro pedido
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="admin-link-row">
        <a href="/admin" className="btn-plain small">
          📋 Lista de pedidos (admin)
        </a>
      </div>

      <h1>Nuevo pedido</h1>
      <div className="subtitle">Elegí una categoría, cargá producto por producto y enviá el pedido cuando termines.</div>

      <div className="category-chips">
        {CATEGORIAS.map((c) => (
          <button
            key={c}
            type="button"
            className={`chip ${activeCategoria === c ? 'active' : ''}`}
            onClick={() => setActiveCategoria(c)}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="category-section">
        <h2 className="category-title">{activeCategoria}</h2>
        <ItemForm categoria={activeCategoria} onAdd={addItem} />

        {itemsCategoriaActiva.length === 0 ? (
          <p className="empty">Todavía no agregaste productos en esta categoría.</p>
        ) : (
          <table className="item-table">
            <thead>
              <tr>
                <th>Imagen</th>
                <th>Código</th>
                <th>Producto</th>
                <th>Talle</th>
                <th>Color</th>
                <th>Cantidad</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {itemsCategoriaActiva.map(({ item, index }) => (
                <tr key={cartKey(item, index)}>
                  <td>{item.imagen ? <img src={item.imagen} alt={item.producto} className="item-thumb" /> : '—'}</td>
                  <td>{item.codigo}</td>
                  <td>{item.producto}</td>
                  <td>{item.talle}</td>
                  <td>{item.color}</td>
                  <td>{item.cantidad}</td>
                  <td>
                    <button type="button" className="btn-plain small" onClick={() => removeItem(index)}>
                      Quitar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <button type="button" className="cart-fab" onClick={() => setShowResumen(true)}>
        📋 Ver pedido completo {totalGeneral > 0 && <span className="cart-badge">{totalGeneral}</span>}
      </button>

      {showResumen && (
        <div className="modal-overlay" onClick={() => setShowResumen(false)}>
          <div className="modal cart-modal" onClick={(e) => e.stopPropagation()}>
            <h2>Pedido completo</h2>

            {cart.length === 0 ? (
              <p className="empty">Todavía no agregaste productos.</p>
            ) : (
              <div className="cart-items">
                {gruposResumen.map((grupo) => (
                  <div key={grupo.categoria} className="resumen-grupo">
                    <div className="resumen-grupo-title">{grupo.categoria}</div>
                    {grupo.items.map(({ item, index }) => (
                      <div className="cart-item" key={cartKey(item, index)}>
                        {item.imagen ? (
                          <img src={item.imagen} alt={item.producto} className="cart-item-img" />
                        ) : (
                          <div className="cart-item-img product-image-empty" />
                        )}
                        <div className="cart-item-info">
                          <div className="cart-item-name">
                            {item.codigo ? `${item.codigo} — ` : ''}
                            {item.producto}
                          </div>
                          <div className="cart-item-sub">
                            Talle {item.talle} · {item.color} · Cant. {item.cantidad}
                          </div>
                        </div>
                        <button type="button" className="btn-plain small" onClick={() => removeItem(index)}>
                          Quitar
                        </button>
                      </div>
                    ))}
                  </div>
                ))}
                <div className="cart-total">Total: {totalGeneral} unidades</div>
              </div>
            )}

            {submitError && <div className="modal-msg err">{submitError}</div>}

            <div className="modal-actions">
              <button type="button" className="btn-plain" onClick={() => setShowResumen(false)}>
                {cart.length === 0 ? 'Cerrar' : 'Seguir cargando'}
              </button>
              {cart.length > 0 && (
                <button type="button" className="btn secondary" disabled={submitting} onClick={handleEnviar}>
                  {submitting ? 'Enviando...' : 'Enviar pedido'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ClientePage;
