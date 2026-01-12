import { useContext } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { AppContext } from "../context/AppContext";

const PrivateRoute = () => {
  const { usuario } = useContext(AppContext);

  const token = localStorage.getItem("token");

  if (!usuario || !token) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
};

export default PrivateRoute;
