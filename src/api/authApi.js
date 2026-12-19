import { apiRequest } from "./client";

// POST /users -> creates an account, returns { id, name, email }
export function registerUser({ name, email, password }) {
    return apiRequest("/users", { method: "POST", body: { name, email, password } });
}

// POST /auth -> returns { token, user }
export function loginUser({ email, password }) {
    return apiRequest("/auth", { method: "POST", body: { email, password } });
}
