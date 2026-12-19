import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
    createCourseworkItem,
    deleteCourseworkItem,
    fetchCourseworkItem,
    fetchCourseworkList,
    updateCourseworkItem,
} from "../api/courseworkApi";
import { useAuth } from "./AuthContext";
import { useFeedback } from "./FeedbackContext";

// Holds the logged-in user's coursework, loaded from the API.
// The database is the source of truth: every change is sent to the API
// first, and the list is updated with what the server sends back.
const CourseworkContext = createContext(null);

export function CourseworkProvider({ children }) {
    const { token, logOut } = useAuth();
    const { showMessage } = useFeedback();

    const [coursework, setCoursework] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [loadError, setLoadError] = useState("");

    // A 401 means the token expired or is invalid: log out and say why.
    const handleAuthError = useCallback((error) => {
        if (error.status === 401) {
            logOut();
            showMessage("Your session has expired. Please log in again.", "error");
            return true;
        }
        return false;
    }, [logOut, showMessage]);

    // Turns an error into what forms need: a message and per-field errors.
    const toFailure = useCallback((error) => {
        handleAuthError(error);
        return { ok: false, status: error.status, error: error.message, fieldErrors: error.fieldErrors ?? {} };
    }, [handleAuthError]);

    // GET /coursework
    const loadCoursework = useCallback(async ({ quiet = false } = {}) => {
        if (!token) return;
        if (!quiet) setIsLoading(true);
        setLoadError("");
        try {
            setCoursework(await fetchCourseworkList(token));
        } catch (error) {
            if (!handleAuthError(error)) setLoadError(error.message);
        } finally {
            setIsLoading(false);
        }
    }, [token, handleAuthError]);

    // Load after login; clear everything after logout so the next user
    // never sees the previous user's data.
    useEffect(() => {
        if (token) {
            loadCoursework();
        } else {
            setCoursework([]);
            setLoadError("");
        }
    }, [token, loadCoursework]);

    function getCourseworkById(id) {
        return coursework.find((item) => String(item.id) === String(id));
    }

    // Replace one item in the list (or add it if it is new)
    function putInList(item) {
        setCoursework((current) => {
            const exists = current.some((existing) => existing.id === item.id);
            return exists
                ? current.map((existing) => (existing.id === item.id ? item : existing))
                : [...current, item];
        });
    }

    // GET /coursework/:id: refreshes one item from the database
    async function refreshCourseworkItem(id) {
        try {
            const item = await fetchCourseworkItem(token, id);
            putInList(item);
            return { ok: true, item };
        } catch (error) {
            // Gone from the database (or not ours): drop it from the list too
            if (error.status === 404 || error.status === 403) {
                setCoursework((current) => current.filter((existing) => String(existing.id) !== String(id)));
            }
            return toFailure(error);
        }
    }

    // POST /coursework
    async function addCoursework(values) {
        try {
            const item = await createCourseworkItem(token, values);
            putInList(item);
            return { ok: true, item };
        } catch (error) {
            return toFailure(error);
        }
    }

    // PATCH /coursework/:id
    async function updateCoursework(id, values) {
        try {
            const item = await updateCourseworkItem(token, id, values);
            putInList(item);
            return { ok: true, item };
        } catch (error) {
            return toFailure(error);
        }
    }

    // DELETE /coursework/:id
    async function deleteCoursework(id) {
        try {
            await deleteCourseworkItem(token, id);
            setCoursework((current) => current.filter((item) => item.id !== id));
            return { ok: true };
        } catch (error) {
            return toFailure(error);
        }
    }

    // Unique course names, offered as quick picks in the form
    const courseNames = useMemo(
        () => [...new Set(coursework.map((item) => item.course))].sort(),
        [coursework]
    );

    const value = {
        coursework,
        courseNames,
        isLoading,
        loadError,
        reloadCoursework: loadCoursework,
        getCourseworkById,
        refreshCourseworkItem,
        addCoursework,
        updateCoursework,
        deleteCoursework,
    };

    return <CourseworkContext.Provider value={value}>{children}</CourseworkContext.Provider>;
}

export function useCoursework() {
    const value = useContext(CourseworkContext);
    if (value === null) throw new Error("useCoursework must be used inside CourseworkProvider");
    return value;
}
