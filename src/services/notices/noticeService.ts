import { collection, doc, getDocs, orderBy, query, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";
import { getDemoState, updateDemoState } from "@/lib/demo/demoStore";
import { getFirebaseServices } from "@/lib/firebase/client";
import { isUsingDemoAdapter, nowIso, randomId, readCollectionAll } from "@/services/shared/helpers";
import type { AttachmentRef, CollegeEvent, Notice, UserProfile } from "@/types/domain";

export async function getNotices(): Promise<Notice[]> {
  if (isUsingDemoAdapter()) {
    return [...getDemoState().notices].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  }
  const services = getFirebaseServices()!;
  const snap = await getDocs(
    query(collection(services.db, "notices"), orderBy("publishedAt", "desc"))
  );
  return snap.docs.map((d) => d.data() as Notice);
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

  const services = getFirebaseServices()!;
  await setDoc(doc(services.db, "notices", noticeId), record);
  return record;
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
  const services = getFirebaseServices()!;
  await updateDoc(doc(services.db, "notices", noticeId), {
    status: "archived",
    updatedAt: serverTimestamp(),
  });
}

export async function getEvents(): Promise<CollegeEvent[]> {
  if (isUsingDemoAdapter()) return getDemoState().events;
  return readCollectionAll<CollegeEvent>("events");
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
  const services = getFirebaseServices()!;
  await setDoc(doc(services.db, "events", eventId), record);
  return record;
}
