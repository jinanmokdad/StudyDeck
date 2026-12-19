import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { loginUser, registerUser } from "../api/authApi";
import { saveLastEmail } from "../storage/preferences";

// Shares the logged-in user and their JWT with every screen.
// The token is kept in memory: closing the app or logging out clears it,
// and the user logs in again.
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);   // { id, name, email }
    const [token, setToken] = useState(null); // JWT string from POST /auth

    // Calls POST /auth. Throws an ApiError if the email or password is wrong.
    const logIn = useCallback(async (email, password) => {
        const result = await loginUser({ email, password });
        setUser(result.user);
        setToken(result.token);
        saveLastEmail(result.user.email); // a small convenience, see storage/preferences.js
        return result.user;
    }, []);

    // Calls POST /users. Does not log in: the user logs in on the next screen.
    const register = useCallback(async (name, email, password) => {
        return registerUser({ name, email, password });
    }, []);

    // Forget the user and the token: the app screens become locked again.
    const logOut = useCallback(() => {
        setUser(null);
        setToken(null);
    }, []);

    const value = useMemo(
        () => ({ user, token, isLoggedIn: token !== null, logIn, register, logOut }),
        [user, token, logIn, register, logOut]
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
    const value = useContext(AuthContext);
    if (value === null) throw new Error("useAuth must be used inside AuthProvider");
    return value;
}
