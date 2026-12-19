import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import colors from "../constants/colors";
import { AuthProvider, useAuth } from "../context/AuthContext";
import { CourseworkProvider } from "../context/CourseworkContext";
import { FeedbackProvider } from "../context/FeedbackContext";

// The providers wrap every screen:
//   FeedbackProvider   - success / error banners
//   AuthProvider       - logged-in user and JWT (Context API)
//   CourseworkProvider - the user's coursework from the API
export default function RootLayout() {
    return (
        <FeedbackProvider>
            <AuthProvider>
                <CourseworkProvider>
                    <StatusBar style="light" />
                    <AppStack />
                </CourseworkProvider>
            </AuthProvider>
        </FeedbackProvider>
    );
}

function AppStack() {
    const { isLoggedIn } = useAuth();

    return (
        <Stack
            screenOptions={{
                headerStyle: { backgroundColor: colors.primary },
                headerTintColor: colors.white,
                headerTitleStyle: { fontWeight: "700" },
                contentStyle: { backgroundColor: colors.background },
            }}
        >
            <Stack.Screen name="index" options={{ headerShown: false }} />
            <Stack.Screen name="login" options={{ title: "Log in" }} />
            <Stack.Screen name="register" options={{ title: "Create account" }} />

            {/* These screens can only be opened while logged in (a token exists). */}
            <Stack.Protected guard={isLoggedIn}>
                <Stack.Screen name="coursework" options={{ title: "My Coursework", headerBackVisible: false, gestureEnabled: false }} />
                <Stack.Screen name="details/[id]" options={{ title: "Details" }} />
                <Stack.Screen name="add" options={{ title: "Add coursework" }} />
                <Stack.Screen name="edit/[id]" options={{ title: "Edit coursework" }} />
                <Stack.Screen name="profile" options={{ title: "Profile" }} />
            </Stack.Protected>
        </Stack>
    );
}
