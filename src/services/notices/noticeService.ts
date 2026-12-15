import { getDemoState, updateDemoState } from "@/lib/demo/demoStore";
import { getSupabaseClient } from "@/lib/supabase/client";
import {
  isUsingDemoAdapter,
  mapRowToDomain,
  nowIso,
  randomId,
  readTableAll,
  upsertTableRow,
} from "@/services/shared/helpers";
import type { AttachmentRef, CollegeEvent, Notice, UserProfile } from "@/types/domain";

export const BATCH_NOTICE_PREFIX = "__BATCH__:";
export const INTERNAL_MARK_PREFIX = "__INTERNAL_MARK__:";

export async function getNotices(): Promise<Notice[]> {
  if (isUsingDemoAdapter()) {
    return [...getDemoState().notices]
      .filter(
        (n) =>
          !(
            n.status === "draft" &&
            (n.title.startsWith(BATCH_NOTICE_PREFIX) || n.title.startsWith(INTERNAL_MARK_PREFIX))
          )
      )
      .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  }
  const supabase = getSupabaseClient()!;
  const { data, error } = await supabase
    .from("notices")
    .select("*")
    .neq("status", "draft")
    .order("published_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? [])
    .map((row) => mapRowToDomain<Notice>(row as Record<string, unknown>))
    .filter(
      (n) =>
        !n.title.startsWith(BATCH_NOTICE_PREFIX) && !n.title.startsWith(INTERNAL_MARK_PREFIX)
    );
}

export async function createNotice(
  input: {
    title: string;
    description: string;
    category: Notice["category"];
    targetType: Notice["targetType"];
    targetIds: string[];
    expiresAt?: string;
    attachmentRefs?: AttachmentRef[];
  },
  actor: UserProfile
): Promise<Notice> {
  const noticeId = randomId("notice");
  const now = nowIso();
  const record: Notice = {
    noticeId,
    title: input.title,
    description: input.description,
    category: input.category,
    targetType: input.targetType,
    targetIds: input.targetIds,
    postedBy: actor.uid,
    postedByName: actor.displayName,
    postedByRole: actor.role,
    publishedAt: now,
    expiresAt: input.expiresAt || null,
    attachmentRefs: input.attachmentRefs ?? [],
    status: "published",
    createdAt: now,
    updatedAt: now,
  };

  if (isUsingDemoAdapter()) {
    updateDemoState((s) => {
      s.notices.unshift(record);
      const recipientUids =
        input.targetType === "college"
          ? s.users.filter((u) => u.isActive).map((u) => u.uid)
          : s.students
              .filter((st) =>
                input.targetIds.includes(st.sectionId) ||
                input.targetIds.includes(st.departmentId) ||
                input.targetIds.includes(st.semesterId)
              )
              .map((st) => st.uid);
      for (const uid of recipientUids) {
        if (uid === actor.uid) continue;
        s.notifications.unshift({
          notificationId: randomId("notif"),
          recipientUid: uid,
          title: "New Notice Published",
          message: input.title,
          type: "notice",
          targetRoute: "/student/notices",
          createdAt: now,
          isRead: false,
        });
      }
      return s;
    });
    return record;
  }

  return upsertTableRow<Notice>(
    "notices",
    record as unknown as Record<string, unknown>,
    "notice_id"
  );
}

export async function archiveNotice(noticeId: string): Promise<void> {
  if (isUsingDemoAdapter()) {
    updateDemoState((s) => {
      s.notices = s.notices.map((n) =>
        n.noticeId === noticeId ? { ...n, status: "archived", updatedAt: nowIso() } : n
      );
      return s;
    });
    return;
  }
  const supabase = getSupabaseClient()!;
  const { error } = await supabase
    .from("notices")
    .update({ status: "archived", updated_at: nowIso() })
    .eq("notice_id", noticeId);
  if (error) throw new Error(error.message);
}

export async function getEvents(): Promise<CollegeEvent[]> {
  if (isUsingDemoAdapter()) return getDemoState().events;
  return readTableAll<CollegeEvent>("events");
}

export async function getPublicCollegeEvents(): Promise<CollegeEvent[]> {
  if (isUsingDemoAdapter()) {
    return getDemoState().events.filter(
      (evt) => evt.status === "published" && evt.targetType === "college"
    );
  }
  const supabase = getSupabaseClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("events")
    .select("*")
    .eq("status", "published")
    .eq("target_type", "college")
    .order("start_date_time", { ascending: true })
    .limit(6);
  if (error || !data) return [];
  return data.map((row) => mapRowToDomain<CollegeEvent>(row as Record<string, unknown>));
}

export async function createEvent(
  input: Omit<CollegeEvent, "eventId" | "status" | "createdBy" | "createdAt" | "updatedAt">,
  actor: UserProfile
): Promise<CollegeEvent> {
  const eventId = randomId("evt");
  const now = nowIso();
  const record: CollegeEvent = {
    ...input,
    eventId,
    status: "published",
    createdBy: actor.uid,
    createdAt: now,
    updatedAt: now,
  };
  if (isUsingDemoAdapter()) {
    updateDemoState((s) => {
      s.events.unshift(record);
      for (const u of s.users.filter((usr) => usr.isActive && usr.uid !== actor.uid)) {
        s.notifications.unshift({
          notificationId: randomId("notif"),
          recipientUid: u.uid,
          title: "Upcoming College Event",
          message: `${input.title} at ${input.venue}`,
          type: "event",
          targetRoute: "/student/notices",
          createdAt: now,
          isRead: false,
        });
      }
      return s;
    });
    return record;
  }
  return upsertTableRow<CollegeEvent>(
    "events",
    record as unknown as Record<string, unknown>,
    "event_id"
  );
}
