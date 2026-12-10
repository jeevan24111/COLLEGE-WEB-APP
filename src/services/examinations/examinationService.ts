import { collection, doc, getDocs, query, serverTimestamp, setDoc, updateDoc, where } from "firebase/firestore";
import { getDemoState, updateDemoState } from "@/lib/demo/demoStore";
import { getFirebaseServices } from "@/lib/firebase/client";
import { isUsingDemoAdapter, nowIso, randomId } from "@/services/shared/helpers";
import type { Examination, ResultRecord, UserProfile } from "@/types/domain";

export async function getExaminations(semesterId?: string): Promise<Examination[]> {
  if (isUsingDemoAdapter()) {
    const list = getDemoState().examinations;
    return semesterId ? list.filter((e) => e.semesterId === semesterId) : list;
  }
  const services = getFirebaseServices()!;
  const q = semesterId
    ? query(collection(services.db, "examinations"), where("semesterId", "==", semesterId))
    : collection(services.db, "examinations");
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as Examination);
}

export async function createExamination(
  input: Omit<Examination, "examId" | "status" | "createdAt" | "updatedAt">,
  actor: UserProfile
): Promise<Examination> {
  const examId = randomId("exam");
  const record: Examination = {
    ...input,
    examId,
    status: "scheduled",
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };

  if (isUsingDemoAdapter()) {
    updateDemoState((s) => {
      s.examinations.unshift(record);
      const targetStudents = s.students.filter((st) => st.semesterId === input.semesterId);
      for (const st of targetStudents) {
        s.notifications.unshift({
          notificationId: randomId("notif"),
          recipientUid: st.uid,
          title: "Examination Schedule Added",
          message: `${input.title} scheduled on ${input.examDate}`,
          type: "exam",
          targetRoute: "/student/examinations",
          createdAt: nowIso(),
          isRead: false,
        });
      }
      s.auditLogs.unshift({
        logId: randomId("audit"),
        actorUid: actor.uid,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: "CREATE_EXAMINATION",
        resourceType: "examinations",
        resourceId: examId,
        afterSummary: { title: input.title, examDate: input.examDate },
        createdAt: nowIso(),
      });
      return s;
    });
    return record;
  }

  const services = getFirebaseServices()!;
  await setDoc(doc(services.db, "examinations", examId), record);
  return record;
}

export async function updateExaminationStatus(
  examId: string,
  status: Examination["status"]
): Promise<void> {
  if (isUsingDemoAdapter()) {
    updateDemoState((s) => {
      s.examinations = s.examinations.map((e) =>
        e.examId === examId ? { ...e, status, updatedAt: nowIso() } : e
      );
      return s;
    });
    return;
  }
  const services = getFirebaseServices()!;
  await updateDoc(doc(services.db, "examinations", examId), { status, updatedAt: serverTimestamp() });
}

export async function getResults(filter?: {
  studentUid?: string;
  publishedOnly?: boolean;
}): Promise<ResultRecord[]> {
  if (isUsingDemoAdapter()) {
    let list = getDemoState().results;
    if (filter?.studentUid) list = list.filter((r) => r.studentUid === filter.studentUid);
    if (filter?.publishedOnly) list = list.filter((r) => r.isPublished);
    return list;
  }
  const services = getFirebaseServices()!;
  const constraints = [];
  if (filter?.studentUid) constraints.push(where("studentUid", "==", filter.studentUid));
  if (filter?.publishedOnly) constraints.push(where("isPublished", "==", true));
  const q = constraints.length
    ? query(collection(services.db, "results"), ...constraints)
    : collection(services.db, "results");
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as ResultRecord);
}

export async function saveResultRecord(
  input: Omit<ResultRecord, "resultId" | "createdAt" | "updatedAt">,
  actor: UserProfile
): Promise<ResultRecord> {
  const resultId = randomId("res");
  const now = nowIso();
  const record: ResultRecord = {
    ...input,
    resultId,
    publishedAt: input.isPublished ? now : null,
    publishedBy: input.isPublished ? actor.uid : null,
    createdAt: now,
    updatedAt: now,
  };

  if (isUsingDemoAdapter()) {
    updateDemoState((s) => {
      s.results.unshift(record);
      if (record.isPublished) {
        s.notifications.unshift({
          notificationId: randomId("notif"),
          recipientUid: record.studentUid,
          title: "Semester Result Published",
          message: `Result published for ${record.subjectName ?? record.subjectId}: ${record.marksObtained}/${record.maxMarks} (${record.grade})`,
          type: "result",
          targetRoute: "/student/results",
          createdAt: now,
          isRead: false,
        });
      }
      return s;
    });
    return record;
  }
  const services = getFirebaseServices()!;
  await setDoc(doc(services.db, "results", resultId), record);
  return record;
}

export async function publishResultRecord(resultId: string, actor: UserProfile): Promise<void> {
  if (isUsingDemoAdapter()) {
    updateDemoState((s) => {
      const now = nowIso();
      s.results = s.results.map((r) => {
        if (r.resultId !== resultId) return r;
        const updated = { ...r, isPublished: true, publishedAt: now, publishedBy: actor.uid, updatedAt: now };
        s.notifications.unshift({
          notificationId: randomId("notif"),
          recipientUid: r.studentUid,
          title: "Semester Result Published",
          message: `Your result for ${r.subjectName ?? r.subjectId} has been published.`,
          type: "result",
          targetRoute: "/student/results",
          createdAt: now,
          isRead: false,
        });
        return updated;
      });
      return s;
    });
    return;
  }
  const services = getFirebaseServices()!;
  await updateDoc(doc(services.db, "results", resultId), {
    isPublished: true,
    publishedAt: serverTimestamp(),
    publishedBy: actor.uid,
    updatedAt: serverTimestamp(),
  });
}
