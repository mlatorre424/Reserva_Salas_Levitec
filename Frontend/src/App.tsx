// App.tsx
// Archivo principal del frontend React
// Aquí definimos el sistema de rutas de la aplicación.

// Importamos los componentes necesarios de React Router
// BrowserRouter → habilita el sistema de navegación
// Routes → contenedor de rutas
// Route → define cada URL y qué componente mostrará
import {
  BrowserRouter,
  Routes,
  Route,
  Outlet,
  Navigate,
} from "react-router-dom";
// Importamos la página que queremos mostrar
import SedesIdPage from "./pages/SedesIdPage";
import DashboardPage from "./pages/DashboardPage";
import UsuariosPage from "./pages/UsuariosPage";
import LoginPage from "./pages/LoginPage";
import UsuariosbySedePage from "./pages/UsuariobySedePage";
import UsuariosRoles from "./pages/UsuariosRoles";
import PrivateRoute from "./components/PrivateRoute";
import Header from "./components/HeaderComponent";
import Footer from "./components/FooterComponent";
import { useContext } from "react";
import { AppContext } from "./context/AppContext";
import ConfirmarAsistencia from "./pages/ConfirmarAsistencia";

// Componente para proteger rutas según rolGlobal
const RoleProtectedRoute = ({
  children,
  allowedRoles,
}: {
  children: React.ReactNode;
  allowedRoles: string[];
}) => {
  const { usuario } = useContext(AppContext);

  if (!usuario) {
    // Si no hay usuario logueado, redirige a login
    return <Navigate to="/" replace />;
  }

  if (!allowedRoles.includes(usuario.rolGlobal ?? "user")) {
    // Si el rolGlobal del usuario no está permitido, redirige dashboard
    return <Navigate to="/dashboard" replace />;
  }

  // Usuario permitido: renderiza la página
  return <>{children}</>;
};

function App() {
  const PrivateLayout = () => (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="pb-16">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
  return (
    // BrowserRouter envuelve TODA la aplicación, permitiendo que funcionen las rutas como en una web normal.
    <BrowserRouter>
      <Routes>
        {/* Dentro de Routes colocamos todas nuestras páginas */}
        {/* Rutas públicas */}
        <Route path="/" element={<LoginPage />} />
        {/*path="/sedes" → URL en el navegador --- element={<SedesPage />} → componente que se muestra al entrar en esa URL*/}
        {/* Rutas privadas */}
        <Route element={<PrivateRoute />}>
          <Route element={<PrivateLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/sedes/:id" element={<SedesIdPage />} />
            <Route
              path="/confirmar-asistencia/:token"
              element={<ConfirmarAsistencia />}
            />

            {/* Protegemos UsuariosPage solo para superAdmin */}
            <Route
              path="/usuarios"
              element={
                <RoleProtectedRoute allowedRoles={["superAdmin"]}>
                  <UsuariosPage />
                </RoleProtectedRoute>
              }
            />
            <Route
              path="/usuariosbyIdSede/:id"
              element={<UsuariosbySedePage />}
            />
            <Route path="/usuariosroles/:id" element={<UsuariosRoles />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
export default App;
