import { onDocumentCreated, onDocumentUpdated } from "firebase-functions/v2/firestore";
import { db } from "../shared/firebase";
import { dispatchNotifications } from "./dispatcher";

async function resolveTargetStudentUids(targetType: string, targetIds: string[]): Promise<string[]> {
  if (targetType === "college") {
    const snap = await db.collection("users").where("isActive", "==", true).get();
    return snap.docs.map((d) => d.id);
  }
  if (targetIds.length === 0) return [];

  const fieldMap: Record<string, string> = {
    department: "departmentId",
    course: "courseId",
    semester: "semesterId",
    section: "sectionId",
  };
  const field = fieldMap[targetType];
  if (!field) return [];

  const snap = await db.collection("students").where(field, "in", targetIds.slice(0, 30)).get();
  return snap.docs.map((d) => (d.data() as { uid: string }).uid);
}

export const onNoticeCreated = onDocumentCreated("notices/{noticeId}", async (event) => {
  const data = event.data?.data() as
    | { title: string; targetType: string; targetIds?: string[]; status: string }
    | undefined;
  if (!data || data.status !== "published") return;

  const recipients = await resolveTargetStudentUids(data.targetType, data.targetIds ?? []);
  await dispatchNotifications({
    recipientUids: recipients,
    title: "New Notice Published",
    message: data.title,
    type: "notice",
    targetRoute: "/student/notices",
    sourceEventId: `notice_${event.params.noticeId}`,
  });
});

export const onAssignmentCreated = onDocumentCreated("assignments/{assignmentId}", async (event) => {
  const data = event.data?.data() as
    | { title: string; sectionId: string; dueDate: string }
    | undefined;
  if (!data) return;

  const recipients = await resolveTargetStudentUids("section", [data.sectionId]);
  await dispatchNotifications({
    recipientUids: recipients,
    title: "New Assignment Posted",
    message: `${data.title} (Due: ${data.dueDate})`,
    type: "assignment",
    targetRoute: `/student/assignments/${event.params.assignmentId}`,
    sourceEventId: `assignment_${event.params.assignmentId}`,
  });
});

export const onExaminationPublished = onDocumentCreated("examinations/{examId}", async (event) => {
  const data = event.data?.data() as
    | { title: string; semesterId: string; examDate: string }
    | undefined;
  if (!data) return;

  const recipients = await resolveTargetStudentUids("semester", [data.semesterId]);
  await dispatchNotifications({
    recipientUids: recipients,
    title: "Examination Schedule Added",
    message: `${data.title} scheduled on ${data.examDate}`,
    type: "exam",
    targetRoute: "/student/examinations",
    sourceEventId: `exam_${event.params.examId}`,
  });
});

export const onResultPublished = onDocumentUpdated("results/{resultId}", async (event) => {
  const before = event.data?.before.data() as { isPublished?: boolean } | undefined;
  const after = event.data?.after.data() as
    | { isPublished?: boolean; studentUid: string; subjectName?: string }
    | undefined;
  if (!after || !after.isPublished || before?.isPublished) return;

  await dispatchNotifications({
    recipientUids: [after.studentUid],
    title: "Semester Result Published",
    message: `Your result${after.subjectName ? ` for ${after.subjectName}` : ""} has been published.`,
    type: "result",
    targetRoute: "/student/results",
    sourceEventId: `result_${event.params.resultId}`,
  });
});

export const onEventCreated = onDocumentCreated("events/{eventId}", async (event) => {
  const data = event.data?.data() as
    | { title: string; targetType?: string; targetIds?: string[]; status?: string }
    | undefined;
  if (!data || data.status !== "published") return;

  const recipients = await resolveTargetStudentUids(data.targetType ?? "college", data.targetIds ?? []);
  await dispatchNotifications({
    recipientUids: recipients,
    title: "Upcoming College Event",
    message: data.title,
    type: "event",
    targetRoute: "/student/notices",
    sourceEventId: `event_${event.params.eventId}`,
  });
});

