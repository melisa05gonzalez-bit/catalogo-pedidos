import ClientePage from './ClientePage';
import AdminPage from './AdminPage';

function App() {
  const isAdmin = window.location.pathname.startsWith('/admin');
  return isAdmin ? <AdminPage /> : <ClientePage />;
}

export default App;
