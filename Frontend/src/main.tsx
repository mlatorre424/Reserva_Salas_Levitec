// Importamos React (necesario para usar JSX)
import React from "react";

// Importamos la función que permite renderizar React en el HTML del navegador
//DOM  el documento HTML convertido en una estructura de objetos que JS pueda manipular
import ReactDOM from "react-dom/client";

// Importamos el componente raíz de nuestra aplicación
import App from "./App.tsx";

import { AppProvider } from "./context/AppContext.tsx";
import "./index.css";

// --------------------------------------------------------------------------
// ReactDOM.createRoot(...)
// Busca en el HTML un elemento con id="root"
// Ese elemento es donde React va a "pintar" toda la aplicación.
// --------------------------------------------------------------------------
ReactDOM.createRoot(document.getElementById("root")!).render(
  // React.StrictMode:
  // Es una herramienta para desarrolladores (solo en modo dev).
  // Ayuda a detectar errores, avisos y malas prácticas.
  <React.StrictMode>
    {/* 
      Aquí colocamos <App />, que es nuestra aplicación principal.
      Todo lo que escribimos dentro de App.tsx se incluye aquí.
    */}
    <AppProvider>
      <App />
    </AppProvider>
  </React.StrictMode>
);
