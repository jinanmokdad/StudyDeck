import { apiRequest } from "./client";

// The app shows "To do" / "Assignment"; the database stores TODO / ASSIGNMENT.
// These maps convert between the two at the API boundary only.
const TYPE_TO_API = { Assignment: "ASSIGNMENT", Quiz: "QUIZ", Project: "PROJECT", Exam: "EXAM" };
const STATUS_TO_API = { "To do": "TODO", "In progress": "IN_PROGRESS", "Done": "DONE" };

const TYPE_FROM_API = Object.fromEntries(Object.entries(TYPE_TO_API).map(([label, value]) => [value, label]));
const STATUS_FROM_API = Object.fromEntries(Object.entries(STATUS_TO_API).map(([label, value]) => [value, label]));

// API item -> the shape the screens use
function fromApi(item) {
    return {
        id: item.id,
        title: item.title,
        course: item.course,
        type: TYPE_FROM_API[item.type] ?? item.type,
        dueDate: item.dueDate,
        weight: item.weight,
        status: STATUS_FROM_API[item.status] ?? item.status,
        notes: item.notes ?? "",
        updatedAt: item.updatedAt,
    };
}

// Form values -> request body (only the fields that were given)
function toApi(values) {
    const body = {};
    if (values.title !== undefined) body.title = values.title;
    if (values.course !== undefined) body.course = values.course;
    if (values.type !== undefined) body.type = TYPE_TO_API[values.type];
    if (values.dueDate !== undefined) body.dueDate = values.dueDate;
    if (values.weight !== undefined) body.weight = values.weight;
    if (values.status !== undefined) body.status = STATUS_TO_API[values.status];
    if (values.notes !== undefined) body.notes = values.notes;
    return body;
}

export async function fetchCourseworkList(token) {
    const items = await apiRequest("/coursework", { token });
    return items.map(fromApi);
}

export async function fetchCourseworkItem(token, id) {
    return fromApi(await apiRequest(`/coursework/${id}`, { token }));
}

export async function createCourseworkItem(token, values) {
    return fromApi(await apiRequest("/coursework", { method: "POST", body: toApi(values), token }));
}

export async function updateCourseworkItem(token, id, values) {
    return fromApi(await apiRequest(`/coursework/${id}`, { method: "PATCH", body: toApi(values), token }));
}

export async function deleteCourseworkItem(token, id) {
    await apiRequest(`/coursework/${id}`, { method: "DELETE", token });
}
