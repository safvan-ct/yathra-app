import { useContext } from "react";
import AuthContextObject from "./AuthContextObject";

export const useAuth = () => useContext(AuthContextObject);

export default useAuth;
