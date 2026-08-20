import { useEffect, useState } from 'react';
import {
  getStoredPassword,
  setStoredPassword,
  clearStoredPassword,
  checkAdminPassword,
  getPedidos,
  getPedidoDetail,
  updatePedidoEstado,
  deletePedido,
  exportPedidosExcel,
} from './adminApi';
import { CATEGORIAS } from './categorias';

function LoginForm({ onSuccess }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await checkAdminPassword(password);
      setStoredPassword(password);
      onSuccess();
    } catch (err) {
      setError('Contraseña incorrecta.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container center-screen">
      <form className="login-box" onSubmit={handleSubmit}>
        <h1>Panel de administración</h1>
        {error && <div className="error">{error}</div>}
        <input
          type="password"
          placeholder="Contraseña"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoFocus
        />
        <button type="submit" className="btn secondary full-width" disabled={loading}>
          {loading ? 'Verificando...' : 'Ingresar'}
        </button>
      </form>
    </div>
  );
}

function PedidoDetailModal({ pedidoId, onClose, onChanged, onDeleted }) {
  const [pedido, setPedido] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getPedidoDetail(pedidoId).then(setPedido).catch((err) => setError(err.message));
  }, [pedidoId]);

  async function toggleEstado() {
    const nuevoEstado = pedido.estado === 'nuevo' ? 'atendido' : 'nuevo';
    try {
      await updatePedidoEstado(pedidoId, nuevoEstado);
      setPedido({ ...pedido, estado: nuevoEstado });
      onChanged();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete() {
    if (!window.confirm('¿Eliminar este pedido? No se puede deshacer.')) return;
    try {
      await deletePedido(pedidoId);
      onDeleted();
    } catch (err) {
      setError(err.message);
    }
  }

  const grupos = pedido
    ? CATEGORIAS.map((c) => ({ categoria: c, items: pedido.items.filter((it) => it.categoria === c) })).filter(
        (g) => g.items.length > 0
      )
    : [];

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>Pedido #{pedidoId}</h2>
        {error && <div className="modal-msg err">{error}</div>}
        {!pedido ? (
          <p>Cargando...</p>
        ) : (
          <>
            <p>
              {new Date(pedido.created_at).toLocaleString('es-AR')} — Estado: {pedido.estado}
            </p>
            {grupos.map((grupo) => (
              <div key={grupo.categoria} style={{ marginBottom: 16 }}>
                <div className="category-title" style={{ fontSize: 14 }}>
                  {grupo.categoria}
                </div>
                <table>
                  <thead>
                    <tr>
                      <th>Imagen</th>
                      <th>Código</th>
                      <th>Producto</th>
                      <th>Talle</th>
                      <th>Color</th>
                      <th>Cantidad</th>
                    </tr>
                  </thead>
                  <tbody>
                    {grupo.items.map((it) => (
                      <tr key={it.id}>
                        <td>{it.imagen ? <img src={it.imagen} alt={it.producto} className="item-thumb" /> : '—'}</td>
                        <td>{it.codigo}</td>
                        <td>{it.producto}</td>
                        <td>{it.talle}</td>
                        <td>{it.color}</td>
                        <td>{it.cantidad}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
            <div className="modal-actions">
              <button type="button" className="btn-plain" onClick={handleDelete} style={{ background: '#fde8e8', color: '#9b1c1c', marginRight: 'auto' }}>
                Eliminar pedido
              </button>
              <button type="button" className="btn-plain" onClick={onClose}>
                Cerrar
              </button>
              <button type="button" className="btn secondary" onClick={toggleEstado}>
                Marcar como {pedido.estado === 'nuevo' ? 'atendido' : 'nuevo'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function AdminPage() {
  const [authed, setAuthed] = useState(false);
  const [checking, setChecking] = useState(true);
  const [pedidos, setPedidos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedId, setSelectedId] = useState(null);

  useEffect(() => {
    const stored = getStoredPassword();
    if (!stored) {
      setChecking(false);
      return;
    }
    checkAdminPassword(stored)
      .then(() => setAuthed(true))
      .catch(() => clearStoredPassword())
      .finally(() => setChecking(false));
  }, []);

  useEffect(() => {
    if (authed) load();
  }, [authed]);

  function load() {
    setLoading(true);
    getPedidos()
      .then(setPedidos)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }

  async function handleExport() {
    setError('');
    try {
      await exportPedidosExcel();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDeleteFromList(id) {
    if (!window.confirm('¿Eliminar este pedido? No se puede deshacer.')) return;
    setError('');
    try {
      await deletePedido(id);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  if (checking) return null;
  if (!authed) return <LoginForm onSuccess={() => setAuthed(true)} />;

  return (
    <div>
      <nav className="tabs">
        <span className="tab active">Pedidos recibidos</span>
        <button
          className="tab"
          onClick={() => {
            clearStoredPassword();
            setAuthed(false);
          }}
        >
          Salir
        </button>
      </nav>
      <div className="container">
        <h1>Pedidos recibidos</h1>

        {error && <div className="error">{error}</div>}
        <div className="export-buttons">
          <button className="btn" onClick={handleExport}>
            Exportar a Excel (una pestaña por categoría)
          </button>
        </div>

        {loading ? (
          <p>Cargando...</p>
        ) : pedidos.length === 0 ? (
          <p className="empty">Todavía no llegaron pedidos.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Pedido</th>
                <th>Fecha</th>
                <th>Ítems</th>
                <th>Cantidad total</th>
                <th>Estado</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {pedidos.map((p) => (
                <tr key={p.id}>
                  <td>#{p.id}</td>
                  <td>{new Date(p.created_at).toLocaleString('es-AR')}</td>
                  <td>{p.total_items}</td>
                  <td>{p.total_cantidad}</td>
                  <td>{p.estado}</td>
                  <td className="actions">
                    <button onClick={() => setSelectedId(p.id)}>Ver</button>
                    <button onClick={() => handleDeleteFromList(p.id)}>Eliminar</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {selectedId && (
          <PedidoDetailModal
            pedidoId={selectedId}
            onClose={() => setSelectedId(null)}
            onChanged={load}
            onDeleted={() => {
              setSelectedId(null);
              load();
            }}
          />
        )}
      </div>
    </div>
  );
}

export default AdminPage;
