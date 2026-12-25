import { useSelector } from "react-redux";
import { Navigate, Outlet, useLocation } from "react-router-dom";

function RequireAuth({ allowedRoles }) {
    const { isLoggedIn, role } = useSelector((state) => state.auth);
    const location = useLocation();

    if (!isLoggedIn) {
        // Remember where the visitor was heading so login can bring them back.
        return <Navigate to="/login" replace state={{ from: location }} />;
    }

    return allowedRoles.includes(role) ? <Outlet /> : <Navigate to="/denied" replace />;
}

export default RequireAuth;
