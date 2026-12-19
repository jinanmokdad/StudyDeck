import Constants from "expo-constants";

// Works out where the Express API is.
// 1. EXPO_PUBLIC_API_URL from the .env file, if it is set.
// 2. Otherwise the computer that is running Expo (same Wi-Fi), on port 3000.
// 3. Otherwise localhost (iOS simulator / web).
function getApiUrl() {
    const fromEnv = process.env.EXPO_PUBLIC_API_URL;
    if (fromEnv && fromEnv.trim().length > 0) {
        return fromEnv.trim().replace(/\/+$/, "");
    }

    // e.g. "192.168.1.10:8081" when the phone loaded the app over Wi-Fi
    const hostUri = Constants.expoConfig?.hostUri ?? "";
    const host = hostUri.split(":")[0];
    if (host && !host.includes("exp.direct")) {
        return `http://${host}:3000`;
    }

    return "http://localhost:3000";
}

export const API_URL = getApiUrl();
