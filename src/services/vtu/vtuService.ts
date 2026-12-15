import { getDemoState, updateDemoState } from "@/lib/demo/demoStore";
import { getSupabaseClient } from "@/lib/supabase/client";
import { INTERNAL_MARK_PREFIX } from "@/services/notices/noticeService";
import {
  isUsingDemoAdapter,
  mapRowToDomain,
  nowIso,
  randomId,
  upsertTableRow,
} from "@/services/shared/helpers";
import type { InternalAssessmentFormat } from "@/lib/utils/vtuGrades";
import type { Notice, UserProfile } from "@/types/domain";

export interface VtuCircularItem {
  id: number;
  date: string;
  title: string;
  link: string;
  category: "Examination" | "Time Table" | "Academic Calendar" | "Circular";
}

export interface InternalMarkRecord {
  markId: string;
  studentId: string;
  studentUid: string;
  usn: string;
  studentName: string;
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  semesterId: string;
  sectionId: string;
  teacherUid: string;
  teacherName: string;
  format: InternalAssessmentFormat;
  assessmentTitle: string;
  marksObtained: number;
  maxMarks: number;
  grade: string;
  resultStatus: "pass" | "fail" | "absent";
  remarks?: string;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

const VTU_FALLBACK_CIRCULARS: VtuCircularItem[] = [
  {
    id: 1,
    date: "2026-12-14",
    title: "VTU Official Examination & Results Announcements Portal",
    link: "https://results.vtu.ac.in/",
    category: "Examination",
  },
  {
    id: 2,
    date: "2026-12-14",
    title: "VTU Examination Circulars & Notification Archive",
    link: "https://vtu.ac.in/en/category/examination/",
    category: "Circular",
  },
  {
    id: 3,
    date: "2026-12-14",
    title: "VTU Examination Time Tables (CBCS & NEP Schemes)",
    link: "https://vtu.ac.in/en/category/examination/time-table/",
    category: "Time Table",
  },
  {
    id: 4,
    date: "2026-12-14",
    title: "VTU Academic Calendar & Notifications",
    link: "https://vtu.ac.in/en/category/academic-calendar/",
    category: "Academic Calendar",
  },
];

function decodeHtmlEntities(raw: string): string {
  return raw
    .replace(/&#038;|&amp;/g, "&")
    .replace(/&#8211;|&ndash;/g, "–")
    .replace(/&#8212;|&mdash;/g, "—")
    .replace(/&#8217;|&#039;/g, "'")
    .replace(/&#8220;|&#8221;|&quot;/g, '"')
    .replace(/<[^>]+>/g, "")
    .trim();
}

export async function fetchVtuNotifications(): Promise<{
  items: VtuCircularItem[];
  source: "live" | "fallback";
}> {
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 7000);
    const res = await fetch(
      "https://vtu.ac.in/wp-json/wp/v2/posts?categories=87,90,106&per_page=10&_fields=id,date,link,title,categories",
      { signal: controller.signal }
    );
    window.clearTimeout(timer);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const posts = (await res.json()) as Array<{
      id: number;
      date: string;
      link: string;
      title?: { rendered?: string };
      categories?: number[];
    }>;
    if (!Array.isArray(posts) || posts.length === 0) {
      return { items: VTU_FALLBACK_CIRCULARS, source: "fallback" };
    }
    const items: VtuCircularItem[] = posts.map((p) => {
      const cats = p.categories ?? [];
      const category: VtuCircularItem["category"] = cats.includes(90)
        ? "Time Table"
        : cats.includes(106)
        ? "Academic Calendar"
        : cats.includes(87)
        ? "Examination"
        : "Circular";
      return {
        id: p.id,
        date: (p.date ?? "").slice(0, 10),
        title: decodeHtmlEntities(p.title?.rendered ?? "VTU Notification"),
        link: p.link ?? "https://vtu.ac.in/",
        category,
      };
    });
    return { items, source: "live" };
  } catch {
    return { items: VTU_FALLBACK_CIRCULARS, source: "fallback" };
  }
}

function noticeToInternalMark(notice: Notice): InternalMarkRecord | null {
  if (!notice.title.startsWith(INTERNAL_MARK_PREFIX)) return null;
  try {
    const payload = JSON.parse(notice.description) as Omit<
      InternalMarkRecord,
      "markId" | "createdAt" | "updatedAt"
    > & { deleted?: boolean };
    if (payload.deleted) return null;
    return {
      ...payload,
      markId: notice.noticeId,
      createdAt: notice.createdAt,
      updatedAt: notice.updatedAt,
    };
  } catch {
    return null;
  }
}

export async function getInternalMarks(filter?: {
  studentUid?: string;
  teacherUid?: string;
  semesterId?: string;
  publishedOnly?: boolean;
}): Promise<InternalMarkRecord[]> {
  let list: InternalMarkRecord[] = [];

  if (isUsingDemoAdapter()) {
    list = getDemoState()
      .notices.map(noticeToInternalMark)
      .filter((m): m is InternalMarkRecord => Boolean(m));
  } else {
    const supabase = getSupabaseClient();
    if (!supabase) return [];
    const { data, error } = await supabase
      .from("notices")
      .select("*")
      .like("title", `${INTERNAL_MARK_PREFIX}%`)
      .eq("status", "draft")
      .order("updated_at", { ascending: false });
    if (error) throw new Error(error.message);
    list = (data ?? [])
      .map((row) => noticeToInternalMark(mapRowToDomain<Notice>(row as Record<string, unknown>)))
      .filter((m): m is InternalMarkRecord => Boolean(m));
  }

  return list.filter((m) => {
    if (filter?.studentUid && m.studentUid !== filter.studentUid) return false;
    if (filter?.teacherUid && m.teacherUid !== filter.teacherUid) return false;
    if (filter?.semesterId && m.semesterId !== filter.semesterId) return false;
    if (filter?.publishedOnly && !m.isPublished) return false;
    return true;
  });
}

export async function saveTeacherInternalMark(
  input: Omit<InternalMarkRecord, "markId" | "teacherUid" | "teacherName" | "createdAt" | "updatedAt"> & {
    markId?: string;
  },
  actor: UserProfile
): Promise<InternalMarkRecord> {
  const markId =
    input.markId ??
    `im-${input.studentUid.slice(0, 8)}-${input.subjectId}-${input.format}-${randomId("").slice(1)}`;
  const now = nowIso();
  const payload = {
    studentId: input.studentId,
    studentUid: input.studentUid,
    usn: input.usn,
    studentName: input.studentName,
    subjectId: input.subjectId,
    subjectCode: input.subjectCode,
    subjectName: input.subjectName,
    semesterId: input.semesterId,
    sectionId: input.sectionId,
    teacherUid: actor.uid,
    teacherName: actor.displayName,
    format: input.format,
    assessmentTitle: input.assessmentTitle,
    marksObtained: Number(input.marksObtained),
    maxMarks: Number(input.maxMarks),
    grade: input.grade,
    resultStatus: input.resultStatus,
    remarks: input.remarks ?? "",
    isPublished: input.isPublished,
  };

  const noticeRecord: Notice = {
    noticeId: markId,
    title: `${INTERNAL_MARK_PREFIX}${markId}`,
    description: JSON.stringify(payload),
    category: "academic",
    targetType: "section",
    targetIds: [input.sectionId, input.studentUid],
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
      const exists = s.notices.some((n) => n.noticeId === markId);
      s.notices = exists
        ? s.notices.map((n) => (n.noticeId === markId ? noticeRecord : n))
        : [noticeRecord, ...s.notices];
      return s;
    });
    return noticeToInternalMark(noticeRecord)!;
  }

  const saved = await upsertTableRow<Notice>(
    "notices",
    noticeRecord as unknown as Record<string, unknown>,
    "notice_id"
  );
  return noticeToInternalMark(saved)!;
}

export async function toggleInternalMarkPublished(
  mark: InternalMarkRecord,
  isPublished: boolean,
  actor: UserProfile
): Promise<InternalMarkRecord> {
  return saveTeacherInternalMark(
    {
      ...mark,
      isPublished,
    },
    actor
  );
}
