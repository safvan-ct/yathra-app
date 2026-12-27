import { createContext } from "react";

// The auth React context. Kept in its own file so AuthContext.jsx exports only
// the AuthProvider component (required for Vite fast refresh).
const AuthContextObject = createContext(null);

export default AuthContextObject;
