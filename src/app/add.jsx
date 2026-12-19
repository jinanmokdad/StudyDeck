import { router } from "expo-router";
import AppScreen from "../components/AppScreen";
import CourseworkForm from "../components/CourseworkForm";
import { useCoursework } from "../context/CourseworkContext";
import { useFeedback } from "../context/FeedbackContext";
import { todayString } from "../utils/dates";

export default function AddCourseworkScreen() {
    const { addCoursework, courseNames } = useCoursework();
    const { showMessage } = useFeedback();

    const emptyValues = {
        title: "",
        course: "",
        type: "Assignment",
        dueDate: todayString(),
        weight: "",
        status: "To do",
        notes: "",
    };

    async function handleAdd(data) {
        // POST /coursework; the new item comes back from the database
        const result = await addCoursework(data);
        if (result.ok) {
            showMessage(`"${result.item.title}" added`);
            router.back(); // back to the list, which now shows the new item
        }
        return result;
    }

    function cancel() {
        router.back();
    }

    return (
        <AppScreen>
            <CourseworkForm
                initialValues={emptyValues}
                submitText="Add coursework"
                courseSuggestions={courseNames}
                onSubmit={handleAdd}
                onCancel={cancel}
            />
        </AppScreen>
    );
}
