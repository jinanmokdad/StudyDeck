import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import AppButton from "../../components/AppButton";
import AppScreen from "../../components/AppScreen";
import ConfirmDialog from "../../components/ConfirmDialog";
import EmptyState from "../../components/EmptyState";
import InfoRow from "../../components/InfoRow";
import LoadingView from "../../components/LoadingView";
import StatusBadge from "../../components/StatusBadge";
import colors from "../../constants/colors";
import { TYPE_ICONS } from "../../constants/coursework";
import { useCoursework } from "../../context/CourseworkContext";
import { useFeedback } from "../../context/FeedbackContext";
import { daysUntil, formatDate, getDueLabel } from "../../utils/dates";

// Details of one coursework item. Only the id is passed in the URL.
// The screen asks the API for the latest version (GET /coursework/:id)
// and reads it from shared state, so edits show up here and in the list.
export default function DetailsScreen() {
    const { id } = useLocalSearchParams();
    const { getCourseworkById, refreshCourseworkItem, updateCoursework, deleteCoursework } = useCoursework();
    const { showMessage } = useFeedback();
    const item = getCourseworkById(id);

    // Loading the item from the API; only shows a spinner if we have nothing to show yet
    const [isFetching, setIsFetching] = useState(true);
    const [fetchError, setFetchError] = useState("");

    useEffect(() => {
        let active = true;
        async function load() {
            setIsFetching(true);
            setFetchError("");
            const result = await refreshCourseworkItem(id);
            if (!active) return;
            if (!result.ok && result.status !== 404 && result.status !== 403) {
                setFetchError(result.error);
            }
            setIsFetching(false);
        }
        load();
        return () => { active = false; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id]);

    const [showDeleteDialog, setShowDeleteDialog] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState("");
    const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

    function goBackToList() {
        if (router.canGoBack()) {
            router.back();
        } else {
            router.replace("/coursework");
        }
    }

    function openEdit() {
        router.push({ pathname: "/edit/[id]", params: { id: item.id } });
    }

    // Quick action: move the item to the next status without opening the form.
    async function moveToNextStatus() {
        const nextStatus = item.status === "To do" ? "In progress" : item.status === "In progress" ? "Done" : "To do";
        setIsUpdatingStatus(true);
        const result = await updateCoursework(item.id, { status: nextStatus });
        setIsUpdatingStatus(false);
        if (result.ok) {
            showMessage(`Status changed to ${nextStatus}`);
        } else {
            showMessage(result.error, "error");
        }
    }

    function askToDelete() {
        setDeleteError("");
        setShowDeleteDialog(true);
    }

    async function confirmDelete() {
        setIsDeleting(true);
        const title = item.title;
        const result = await deleteCoursework(item.id);
        setIsDeleting(false);
        setShowDeleteDialog(false);

        if (result.ok) {
            showMessage(`"${title}" deleted`);
            goBackToList();
        } else {
            setDeleteError(result.error);
        }
    }

    if (!item && isFetching) {
        return <AppScreen><LoadingView message="Loading details..." /></AppScreen>;
    }

    if (!item && fetchError) {
        return (
            <AppScreen>
                <EmptyState
                    icon="cloud-offline-outline"
                    title="Could not load this item"
                    message={fetchError}
                    actionText="Back to my coursework"
                    onAction={goBackToList}
                />
            </AppScreen>
        );
    }

    if (!item) {
        return (
            <AppScreen>
                <EmptyState
                    icon="alert-circle-outline"
                    title="Coursework not found"
                    message="It may have been deleted, or it belongs to another account."
                    actionText="Back to my coursework"
                    onAction={goBackToList}
                />
            </AppScreen>
        );
    }

    const days = daysUntil(item.dueDate);
    const isDone = item.status === "Done";
    let countdownStyle = styles.countdownNormal;
    if (isDone) countdownStyle = styles.countdownDone;
    else if (days <= 3) countdownStyle = styles.countdownUrgent;

    return (
        <AppScreen>
            <StatusBadge status={item.status} />
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.course}>{item.course}</Text>

            <View style={[styles.countdown, countdownStyle]}>
                <Text style={styles.countdownText}>{getDueLabel(item.dueDate, item.status)}</Text>
                {!isDone && <Text style={styles.countdownSub}>Due {formatDate(item.dueDate)}</Text>}
            </View>

            <View style={styles.card}>
                <InfoRow icon={TYPE_ICONS[item.type] ?? "document-outline"} label="Type" value={item.type} />
                <InfoRow icon="calendar-outline" label="Due date" value={formatDate(item.dueDate)} />
                <InfoRow icon="pie-chart-outline" label="Weight" value={`${item.weight}% of the final grade`} />
                <InfoRow icon="flag-outline" label="Status" value={item.status} />
                <InfoRow icon="create-outline" label="Notes" value={item.notes ? item.notes : "No notes"} isLast />
            </View>

            {deleteError.length > 0 && <Text style={styles.error}>{deleteError}</Text>}

            <AppButton text={getStatusButtonText(item.status)} onPress={moveToNextStatus} loading={isUpdatingStatus} />
            <AppButton text="Edit" onPress={openEdit} variant="secondary" />
            <AppButton text="Delete" onPress={askToDelete} variant="danger" />

            <ConfirmDialog
                visible={showDeleteDialog}
                title="Delete coursework?"
                message={`"${item.title}" will be removed permanently. This cannot be undone.`}
                confirmText="Delete"
                busy={isDeleting}
                onConfirm={confirmDelete}
                onCancel={() => setShowDeleteDialog(false)}
            />
        </AppScreen>
    );
}

function getStatusButtonText(status) {
    if (status === "To do") return "Start working (In progress)";
    if (status === "In progress") return "Mark as done";
    return "Reopen (back to To do)";
}

const styles = StyleSheet.create({
    title: { fontSize: 26, fontWeight: "800", color: colors.text, marginTop: 10 },
    course: { fontSize: 16, color: colors.textMuted, marginTop: 4 },
    countdown: { borderRadius: 14, padding: 16, marginTop: 18 },
    countdownNormal: { backgroundColor: colors.primary },
    countdownUrgent: { backgroundColor: colors.danger },
    countdownDone: { backgroundColor: colors.success },
    countdownText: { color: colors.white, fontSize: 22, fontWeight: "800" },
    countdownSub: { color: colors.white, fontSize: 15, marginTop: 4, opacity: 0.9 },
    error: { color: colors.danger, fontSize: 15, marginBottom: 8 },
    card: { backgroundColor: colors.card, borderRadius: 16, paddingHorizontal: 16, marginTop: 16, marginBottom: 16, borderWidth: 1, borderColor: colors.border },
});
