import { useState } from "react";
import AuthContext from "./AuthContext";
import { loginOrganizer, registerOrganizer } from "../api/auth.api";

export default function AuthProvider({ children }) {
  const [organizer, setOrganizer] = useState(() => {
    const token = localStorage.getItem("shaadi_token");
    const saved = localStorage.getItem("shaadi_organizer");

    if (!token || !saved) return null;

    try {
      return JSON.parse(saved);
    } catch {
      localStorage.removeItem("shaadi_organizer");
      return null;
    }
  });

  const [loading] = useState(false);

  const saveSession = (result) => {
    const { token, organizer: user } = result.data;

    localStorage.setItem("shaadi_token", token);
    localStorage.setItem("shaadi_organizer", JSON.stringify(user));
    setOrganizer(user);

    return user;
  };

  const login = async (credentials) => {
    const result = await loginOrganizer(credentials);
    return saveSession(result);
  };

  const register = async (organizerData) => {
    const result = await registerOrganizer(organizerData);
    return saveSession(result);
  };

  const logout = () => {
    localStorage.removeItem("shaadi_token");
    localStorage.removeItem("shaadi_organizer");
    setOrganizer(null);
  };

  return (
    <AuthContext.Provider
      value={{
        organizer,
        loading,
        isAuthenticated: Boolean(
          organizer && localStorage.getItem("shaadi_token")
        ),
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}