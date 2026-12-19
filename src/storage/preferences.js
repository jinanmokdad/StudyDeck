import AsyncStorage from "@react-native-async-storage/async-storage";

// AsyncStorage is no longer used for coursework (that lives in the database).
// It only remembers the last email used to log in, so the login form can
// fill it in next time. No passwords or tokens are stored here.
const LAST_EMAIL_KEY = "studydeck:lastEmail";

export async function saveLastEmail(email) {
    try {
        await AsyncStorage.setItem(LAST_EMAIL_KEY, email);
    } catch {
        // Not important enough to bother the user about
    }
}

export async function loadLastEmail() {
    try {
        return (await AsyncStorage.getItem(LAST_EMAIL_KEY)) ?? "";
    } catch {
        return "";
    }
}
