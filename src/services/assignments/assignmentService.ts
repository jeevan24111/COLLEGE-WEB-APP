import { collection, doc, getDocs, query, serverTimestamp, setDoc, updateDoc, where } from "firebase/firestore";
import { getDemoState, updateDemoState } from "@/lib/demo/demoStore";
import { getFirebaseServices } from "@/lib/firebase/client";
import { isUsingDemoAdapter, nowIso, randomId } from "@/services/shared/helpers";
import type { Assignment, AssignmentSubmission, AttachmentRef, StudentRecord, UserProfile } from "@/types/domain";

export async function getAssignments(filter?: {
  sectionId?: string;
  teacherUid?: string;
}): Promise<Assignment[]> {
  if (isUsingDemoAdapter()) {
    let list = getDemoState().assignments;
    if (filter?.sectionId) list = list.filter((a) => a.sectionId === filter.sectionId);
    if (filter?.teacherUid) list = list.filter((a) => a.teacherUid === filter.teacherUid);
    return list;
  }
  const services = getFirebaseServices()!;
  const constraints = [];
  if (filter?.sectionId) constraints.push(where("sectionId", "==", filter.sectionId));
  if (filter?.teacherUid) constraints.push(where("teacherUid", "==", filter.teacherUid));
  const q = constraints.length
    ? query(collection(services.db, "assignments"), ...constraints)
    : collection(services.db, "assignments");
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as Assignment);
}

export async function createAssignment(
  input: Omit<Assignment, "assignmentId" | "teacherId" | "teacherUid" | "teacherName" | "createdAt" | "updatedAt" | "status">,
  actor: UserProfile
): Promise<Assignment> {
  const assignmentId = randomId("asg");
  const now = nowIso();
  const record: Assignment = {
    ...input,
    assignmentId,
    teacherId: actor.uid,
    teacherUid: actor.uid,
    teacherName: actor.displayName,
    status: "active",
    createdAt: now,
    updatedAt: now,
  };
  if (isUsingDemoAdapter()) {
    updateDemoState((s) => {
      s.assignments.unshift(record);
      for (const st of s.students.filter((stu) => stu.sectionId === input.sectionId)) {
        s.notifications.unshift({
          notificationId: randomId("notif"),
          recipientUid: st.uid,
          title: "New Assignment Posted",
          message: `${input.title} (Due: ${input.dueDate})`,
          type: "assignment",
          targetRoute: `/student/assignments/${assignmentId}`,
          createdAt: now,
          isRead: false,
        });
      }
      return s;
    });
    return record;
  }
  const services = getFirebaseServices()!;
  await setDoc(doc(services.db, "assignments", assignmentId), record);
  return record;
}

export async function getSubmissions(filter?: {
  assignmentId?: string;
  studentUid?: string;
}): Promise<AssignmentSubmission[]> {
  if (isUsingDemoAdapter()) {
    let list = getDemoState().assignmentSubmissions;
    if (filter?.assignmentId) list = list.filter((s) => s.assignmentId === filter.assignmentId);
    if (filter?.studentUid) list = list.filter((s) => s.studentUid === filter.studentUid);
    return list;
  }
  const services = getFirebaseServices()!;
  const constraints = [];
  if (filter?.assignmentId) constraints.push(where("assignmentId", "==", filter.assignmentId));
  if (filter?.studentUid) constraints.push(where("studentUid", "==", filter.studentUid));
  const q = constraints.length
    ? query(collection(services.db, "assignmentSubmissions"), ...constraints)
    : collection(services.db, "assignmentSubmissions");
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as AssignmentSubmission);
}

export async function submitAssignment(input: {
  assignment: Assignment;
  student: StudentRecord;
  textResponse: string;
  fileRefs: AttachmentRef[];
}): Promise<AssignmentSubmission> {
  const submissionId = `${input.assignment.assignmentId}_${input.student.studentId}`;
  const today = new Date().toISOString().slice(0, 10);
  const isLate = today > input.assignment.dueDate;
  const record: AssignmentSubmission = {
    submissionId,
    assignmentId: input.assignment.assignmentId,
    studentId: input.student.studentId,
    studentUid: input.student.uid,
    studentName: input.student.displayName,
    usn: input.student.usn,
    submittedAt: nowIso(),
    fileRefs: input.fileRefs,
    textResponse: input.textResponse,
    status: isLate ? "late" : "submitted",
    feedback: null,
    marks: null,
    marksReleased: false,
  };
  if (isUsingDemoAdapter()) {
    updateDemoState((s) => {
      const exists = s.assignmentSubmissions.some((sub) => sub.submissionId === submissionId);
      s.assignmentSubmissions = exists
        ? s.assignmentSubmissions.map((sub) => (sub.submissionId === submissionId ? record : sub))
        : [record, ...s.assignmentSubmissions];
      return s;
    });
    return record;
  }
  const services = getFirebaseServices()!;
  await setDoc(doc(services.db, "assignmentSubmissions", submissionId), record, { merge: true });
  return record;
}

export async function reviewSubmission(
  submissionId: string,
  input: { marks: number; feedback: string; marksReleased: boolean },
  actor: UserProfile
): Promise<void> {
  if (isUsingDemoAdapter()) {
    updateDemoState((s) => {
      s.assignmentSubmissions = s.assignmentSubmissions.map((sub) =>
        sub.submissionId === submissionId
          ? {
              ...sub,
              marks: input.marks,
              feedback: input.feedback,
              marksReleased: input.marksReleased,
              status: "reviewed",
              reviewedBy: actor.uid,
              reviewedAt: nowIso(),
            }
          : sub
      );
      return s;
    });
    return;
  }
  const services = getFirebaseServices()!;
  await updateDoc(doc(services.db, "assignmentSubmissions", submissionId), {
    marks: input.marks,
    feedback: input.feedback,
    marksReleased: input.marksReleased,
    status: "reviewed",
    reviewedBy: actor.uid,
    reviewedAt: serverTimestamp(),
  });
}
