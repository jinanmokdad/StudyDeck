import { Link, router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import AppButton from "../components/AppButton";
import AppScreen from "../components/AppScreen";
import AppTextInput from "../components/AppTextInput";
import FormField from "../components/FormField";
import colors from "../constants/colors";
import { useAuth } from "../context/AuthContext";
import { loadLastEmail } from "../storage/preferences";
import getFieldErrors from "../validation/getFieldErrors";
import loginSchema from "../validation/loginSchema";

export default function LoginScreen() {
    const { logIn } = useAuth();
    const params = useLocalSearchParams(); // ?email=... after creating an account

    // Form values and errors belong to this screen only
    const [email, setEmail] = useState(typeof params.email === "string" ? params.email : "");
    const [password, setPassword] = useState("");
    const [fieldErrors, setFieldErrors] = useState({});
    const [loginError, setLoginError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Fill in the email used last time (kept in AsyncStorage)
    useEffect(() => {
        if (email) return;
        loadLastEmail().then((saved) => {
            if (saved) setEmail((current) => current || saved);
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    async function handleLogin() {
        setFieldErrors({});
        setLoginError("");

        // 1. Check the form with Zod before sending anything
        const result = loginSchema.safeParse({ email, password });
        if (!result.success) {
            setFieldErrors(getFieldErrors(result.error));
            return;
        }

        // 2. Ask the API: POST /auth compares the password with the saved hash
        setIsSubmitting(true);
        try {
            await logIn(result.data.email, result.data.password);
        } catch (error) {
            setIsSubmitting(false);
            setLoginError(error.message); // e.g. "Invalid email or password."
            return;
        }
        setIsSubmitting(false);

        // 3. Logged in: close Welcome/Login and replace them with My Coursework,
        //    so Back cannot return to the login screen
        if (router.canDismiss()) router.dismissAll();
        router.replace("/coursework");
    }

    return (
        <AppScreen>
            <Text style={styles.heading}>Welcome back</Text>
            <Text style={styles.subtitle}>Log in to see your coursework.</Text>

            <FormField label="Email" error={fieldErrors.email}>
                <AppTextInput
                    value={email}
                    onChangeText={setEmail}
                    placeholder="you@example.com"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoComplete="email"
                    textContentType="emailAddress"
                    hasError={Boolean(fieldErrors.email)}
                />
            </FormField>

            <FormField label="Password" error={fieldErrors.password}>
                <AppTextInput
                    value={password}
                    onChangeText={setPassword}
                    placeholder="Your password"
                    secureTextEntry
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoComplete="current-password"
                    textContentType="password"
                    onSubmitEditing={handleLogin}
                    hasError={Boolean(fieldErrors.password)}
                />
            </FormField>

            {loginError.length > 0 && (
                <View style={styles.errorBox}>
                    <Text style={styles.errorText}>{loginError}</Text>
                </View>
            )}

            <AppButton text="Log in" onPress={handleLogin} loading={isSubmitting} />

            <View style={styles.switchRow}>
                <Text style={styles.switchText}>New to StudyDeck?</Text>
                <Link href="/register" replace style={styles.switchLink}>Create an account</Link>
            </View>
        </AppScreen>
    );
}

const styles = StyleSheet.create({
    heading: { fontSize: 28, fontWeight: "800", color: colors.primaryDark },
    subtitle: { fontSize: 16, color: colors.textMuted, marginTop: 4, marginBottom: 24 },
    errorBox: { backgroundColor: colors.dangerLight, borderRadius: 10, padding: 12, marginBottom: 8 },
    errorText: { color: colors.danger, fontSize: 15 },
    switchRow: { flexDirection: "row", justifyContent: "center", flexWrap: "wrap", gap: 6, marginTop: 20 },
    switchText: { color: colors.textMuted, fontSize: 15 },
    switchLink: { color: colors.primary, fontSize: 15, fontWeight: "700" },
});
