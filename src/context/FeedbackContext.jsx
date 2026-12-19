import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { View } from "react-native";
import FeedbackBanner from "../components/FeedbackBanner";

// Shows short messages such as "Coursework added" from any screen.
const FeedbackContext = createContext(null);

export function FeedbackProvider({ children }) {
    const [feedback, setFeedback] = useState({ message: "", type: "success" });

    const showMessage = useCallback((message, type = "success") => {
        setFeedback({ message, type });
    }, []);

    const hideMessage = useCallback(() => {
        setFeedback({ message: "", type: "success" });
    }, []);

    // Hide the banner automatically after 3.5 seconds
    useEffect(() => {
        if (!feedback.message) return;
        const timer = setTimeout(hideMessage, 3500);
        return () => clearTimeout(timer);
    }, [feedback, hideMessage]);

    return (
        <FeedbackContext.Provider value={{ showMessage }}>
            <View style={{ flex: 1 }}>
                {children}
                <FeedbackBanner message={feedback.message} type={feedback.type} onDismiss={hideMessage} />
            </View>
        </FeedbackContext.Provider>
    );
}

export function useFeedback() {
    const value = useContext(FeedbackContext);
    if (value === null) throw new Error("useFeedback must be used inside FeedbackProvider");
    return value;
}
