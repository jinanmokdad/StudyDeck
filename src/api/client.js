import { API_URL } from "../config/api";

// An error from the API, with the HTTP status and any per-field messages.
export class ApiError extends Error {
    constructor(message, status, fieldErrors = {}) {
        super(message);
        this.status = status;
        this.fieldErrors = fieldErrors;
    }
}

const TIMEOUT_MS = 15000;

// Every request to the backend goes through here.
//   path   - e.g. "/coursework/3"
//   method - "GET", "POST", "PATCH" or "DELETE"
//   body   - object sent as JSON
//   token  - the JWT; sent as "Authorization: Bearer <token>"
export async function apiRequest(path, { method = "GET", body, token } = {}) {
    const headers = { Accept: "application/json" };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (token) headers.Authorization = `Bearer ${token}`;

    // Give up after 15 seconds instead of spinning forever
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

    let response;
    try {
        response = await fetch(`${API_URL}${path}`, {
            method,
            headers,
            body: body !== undefined ? JSON.stringify(body) : undefined,
            signal: controller.signal,
        });
    } catch {
        throw new ApiError(
            `Can't reach the StudyDeck server at ${API_URL}. Check that the backend is running and the API address is correct.`,
            0
        );
    } finally {
        clearTimeout(timer);
    }

    // 204 No Content (e.g. after a delete) has no body
    if (response.status === 204) return null;

    let data = null;
    try {
        data = await response.json();
    } catch {
        data = null;
    }

    if (!response.ok) {
        const message = data?.error ?? `Request failed (${response.status}).`;
        throw new ApiError(message, response.status, data?.details ?? {});
    }

    return data;
}
