import { Link, router } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import AppButton from "../components/AppButton";
import AppScreen from "../components/AppScreen";
import AppTextInput from "../components/AppTextInput";
import FormField from "../components/FormField";
import colors from "../constants/colors";
import { useAuth } from "../context/AuthContext";
import { useFeedback } from "../context/FeedbackContext";
import getFieldErrors from "../validation/getFieldErrors";
import registerSchema from "../validation/registerSchema";

export default function RegisterScreen() {
    const { register } = useAuth();
    const { showMessage } = useFeedback();

    // Form state stays in this screen
    const [values, setValues] = useState({ name: "", email: "", password: "", confirmPassword: "" });
    const [fieldErrors, setFieldErrors] = useState({});
    const [formError, setFormError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    function setField(name, value) {
        setValues((current) => ({ ...current, [name]: value }));
        setFieldErrors((current) => ({ ...current, [name]: undefined }));
    }

    async function handleRegister() {
        setFormError("");

        // 1. Check the form with Zod
        const result = registerSchema.safeParse(values);
        if (!result.success) {
            setFieldErrors(getFieldErrors(result.error));
            return;
        }
        setFieldErrors({});

        // 2. POST /users: the API hashes the password with bcrypt and saves the user
        setIsSubmitting(true);
        try {
            const { name, email, password } = result.data;
            const user = await register(name, email, password);
            showMessage("Account created. You can log in now.");
            router.replace({ pathname: "/login", params: { email: user.email } });
        } catch (error) {
            // e.g. 409 "An account with this email already exists."
            setFieldErrors(error.fieldErrors ?? {});
            setFormError(error.message);
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <AppScreen>
            <Text style={styles.heading}>Create your account</Text>
            <Text style={styles.subtitle}>Your coursework is saved to your account, so only you can see it.</Text>

            <FormField label="Name" error={fieldErrors.name}>
                <AppTextInput
                    value={values.name}
                    onChangeText={(text) => setField("name", text)}
                    placeholder="Your name"
                    autoComplete="name"
                    textContentType="name"
                    hasError={Boolean(fieldErrors.name)}
                />
            </FormField>

            <FormField label="Email" error={fieldErrors.email}>
                <AppTextInput
                    value={values.email}
                    onChangeText={(text) => setField("email", text)}
                    placeholder="you@example.com"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoComplete="email"
                    textContentType="emailAddress"
                    hasError={Boolean(fieldErrors.email)}
                />
            </FormField>

            <FormField label="Password" error={fieldErrors.password} hint="At least 8 characters">
                <AppTextInput
                    value={values.password}
                    onChangeText={(text) => setField("password", text)}
                    placeholder="Choose a password"
                    secureTextEntry
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoComplete="new-password"
                    textContentType="newPassword"
                    hasError={Boolean(fieldErrors.password)}
                />
            </FormField>

            <FormField label="Confirm password" error={fieldErrors.confirmPassword}>
                <AppTextInput
                    value={values.confirmPassword}
                    onChangeText={(text) => setField("confirmPassword", text)}
                    placeholder="Type it again"
                    secureTextEntry
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoComplete="new-password"
                    textContentType="newPassword"
                    onSubmitEditing={handleRegister}
                    hasError={Boolean(fieldErrors.confirmPassword)}
                />
            </FormField>

            {formError.length > 0 && (
                <View style={styles.errorBox}>
                    <Text style={styles.errorText}>{formError}</Text>
                </View>
            )}

            <AppButton text="Create account" onPress={handleRegister} loading={isSubmitting} />

            <View style={styles.switchRow}>
                <Text style={styles.switchText}>Already have an account?</Text>
                <Link href="/login" replace style={styles.switchLink}>Log in</Link>
            </View>
        </AppScreen>
    );
}

const styles = StyleSheet.create({
    heading: { fontSize: 28, fontWeight: "800", color: colors.primaryDark },
    subtitle: { fontSize: 16, color: colors.textMuted, marginTop: 4, marginBottom: 24, lineHeight: 22 },
    errorBox: { backgroundColor: colors.dangerLight, borderRadius: 10, padding: 12, marginBottom: 8 },
    errorText: { color: colors.danger, fontSize: 15 },
    switchRow: { flexDirection: "row", justifyContent: "center", flexWrap: "wrap", gap: 6, marginTop: 20 },
    switchText: { color: colors.textMuted, fontSize: 15 },
    switchLink: { color: colors.primary, fontSize: 15, fontWeight: "700" },
});
