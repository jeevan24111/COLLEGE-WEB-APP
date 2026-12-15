import { getDemoState, updateDemoState } from "@/lib/demo/demoStore";
import { getSupabaseClient } from "@/lib/supabase/client";
import { BATCH_NOTICE_PREFIX } from "@/services/notices/noticeService";
import {
  isUsingDemoAdapter,
  mapRowToDomain,
  nowIso,
  randomId,
  upsertTableRow,
} from "@/services/shared/helpers";
import type { Notice, StudentBatch, UserProfile } from "@/types/domain";

interface BatchPayload {
  name: string;
  description: string;
  sectionName?: string;
  studentIds: string[];
  studentUids: string[];
  deleted?: boolean;
}

function noticeToBatch(notice: Notice): StudentBatch | null {
  if (!notice.title.startsWith(BATCH_NOTICE_PREFIX)) return null;
  try {
    const parsed = JSON.parse(notice.description) as BatchPayload;
    if (parsed.deleted) return null;
    return {
      batchId: notice.noticeId,
      name: parsed.name,
      description: parsed.description ?? "",
      sectionId: notice.targetIds[0] ?? "",
      sectionName: parsed.sectionName,
      teacherUid: notice.postedBy,
      teacherName: notice.postedByName,
      studentIds: Array.isArray(parsed.studentIds) ? parsed.studentIds : [],
      studentUids: Array.isArray(parsed.studentUids) ? parsed.studentUids : [],
      createdAt: notice.createdAt,
      updatedAt: notice.updatedAt,
    };
  } catch {
    return null;
  }
}

export async function getBatches(filter?: {
  sectionId?: string;
  teacherUid?: string;
  studentUid?: string;
}): Promise<StudentBatch[]> {
  let list: StudentBatch[] = [];

  if (isUsingDemoAdapter()) {
    list = getDemoState()
      .notices.map(noticeToBatch)
      .filter((b): b is StudentBatch => Boolean(b));
  } else {
    const supabase = getSupabaseClient();
    if (!supabase) return [];
    const { data, error } = await supabase
      .from("notices")
      .select("*")
      .like("title", `${BATCH_NOTICE_PREFIX}%`)
      .eq("status", "draft")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    list = (data ?? [])
      .map((row) => noticeToBatch(mapRowToDomain<Notice>(row as Record<string, unknown>)))
      .filter((b): b is StudentBatch => Boolean(b));
  }

  return list.filter((b) => {
    if (filter?.sectionId && b.sectionId !== filter.sectionId) return false;
    if (filter?.teacherUid && b.teacherUid !== filter.teacherUid) return false;
    if (filter?.studentUid && !b.studentUids.includes(filter.studentUid)) return false;
    return true;
  });
}

export async function saveBatch(
  input: {
    batchId?: string;
    name: string;
    description: string;
    sectionId: string;
    sectionName?: string;
    studentIds: string[];
    studentUids: string[];
  },
  actor: UserProfile
): Promise<StudentBatch> {
  const batchId = input.batchId ?? randomId("batch");
  const now = nowIso();
  const payload: BatchPayload = {
    name: input.name.trim(),
    description: input.description.trim(),
    sectionName: input.sectionName,
    studentIds: input.studentIds,
    studentUids: input.studentUids,
  };

  const noticeRecord: Notice = {
    noticeId: batchId,
    title: `${BATCH_NOTICE_PREFIX}${batchId}`,
    description: JSON.stringify(payload),
    category: "academic",
    targetType: "section",
    targetIds: [input.sectionId],
    postedBy: actor.uid,
    postedByName: actor.displayName,
    postedByRole: actor.role,
    publishedAt: now,
    expiresAt: null,
    attachmentRefs: [],
    status: "draft",
    createdAt: now,
    updatedAt: now,
  };

  if (isUsingDemoAdapter()) {
    updateDemoState((s) => {
      const exists = s.notices.some((n) => n.noticeId === batchId);
      s.notices = exists
        ? s.notices.map((n) => (n.noticeId === batchId ? noticeRecord : n))
        : [noticeRecord, ...s.notices];
      return s;
    });
    return noticeToBatch(noticeRecord)!;
  }

  const saved = await upsertTableRow<Notice>(
    "notices",
    noticeRecord as unknown as Record<string, unknown>,
    "notice_id"
  );
  return noticeToBatch(saved)!;
}

export async function deleteBatch(batchId: string): Promise<void> {
  if (isUsingDemoAdapter()) {
    updateDemoState((s) => {
      s.notices = s.notices.filter((n) => n.noticeId !== batchId);
      return s;
    });
    return;
  }
  const supabase = getSupabaseClient()!;
  const { error } = await supabase
    .from("notices")
    .update({ status: "archived", updated_at: nowIso() })
    .eq("notice_id", batchId);
  if (error) throw new Error(error.message);
}
