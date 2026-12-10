import { getDemoState, updateDemoState } from "@/lib/demo/demoStore";
import { getSupabaseClient } from "@/lib/supabase/client";
import {
  isUsingDemoAdapter,
  mapRowToDomain,
  nowIso,
  randomId,
  upsertTableRow,
} from "@/services/shared/helpers";
import type { Examination, ResultRecord, UserProfile } from "@/types/domain";

export async function getExaminations(semesterId?: string): Promise<Examination[]> {
  if (isUsingDemoAdapter()) {
    const list = getDemoState().examinations;
    return semesterId ? list.filter((e) => e.semesterId === semesterId) : list;
  }
  const supabase = getSupabaseClient()!;
  let query = supabase.from("examinations").select("*");
  if (semesterId) query = query.eq("semester_id", semesterId);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => mapRowToDomain<Examination>(row as Record<string, unknown>));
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

  return upsertTableRow<Examination>(
    "examinations",
    record as unknown as Record<string, unknown>,
    "exam_id"
  );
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
  const supabase = getSupabaseClient()!;
  const { error } = await supabase
    .from("examinations")
    .update({ status, updated_at: nowIso() })
    .eq("exam_id", examId);
  if (error) throw new Error(error.message);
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
  const supabase = getSupabaseClient()!;
  let query = supabase.from("results").select("*");
  if (filter?.studentUid) query = query.eq("student_uid", filter.studentUid);
  if (filter?.publishedOnly) query = query.eq("is_published", true);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => {
    const mapped = mapRowToDomain<ResultRecord>(row as Record<string, unknown>);
    return {
      ...mapped,
      marksObtained: Number(mapped.marksObtained),
      maxMarks: Number(mapped.maxMarks),
    };
  });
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

  return upsertTableRow<ResultRecord>(
    "results",
    record as unknown as Record<string, unknown>,
    "result_id"
  );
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
  const supabase = getSupabaseClient()!;
  const now = nowIso();
  const { error } = await supabase
    .from("results")
    .update({
      is_published: true,
      published_at: now,
      published_by: actor.uid,
      updated_at: now,
    })
    .eq("result_id", resultId);
  if (error) throw new Error(error.message);
}
