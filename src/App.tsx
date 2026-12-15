import { Suspense, lazy } from "react";
import { Navigate, Outlet, Route, Routes } from "react-router-dom";
import { AppProviders } from "@/components/providers/AppProviders";
import { RoleGuard } from "@/features/auth/AuthContext";
import { AppShell } from "@/components/layout/AppShell";
import type { UserRole } from "@/types/domain";

import { HomeRedirectView } from "@/features/auth/HomeRedirectView";
import { LoginFormView } from "@/features/auth/LoginFormView";
import { ForgotPasswordView } from "@/features/auth/ForgotPasswordView";
import { UnauthorizedView } from "@/features/auth/UnauthorizedView";
import { AccountDisabledView } from "@/features/auth/AccountDisabledView";

const StudentDashboardView = lazy(() =>
  import("@/features/dashboard/StudentDashboardView").then((m) => ({ default: m.StudentDashboardView }))
);
const StudentAttendanceView = lazy(() =>
  import("@/features/attendance/StudentAttendanceView").then((m) => ({ default: m.StudentAttendanceView }))
);
const StudentSubjectAttendanceView = lazy(() =>
  import("@/features/attendance/StudentSubjectAttendanceView").then((m) => ({
    default: m.StudentSubjectAttendanceView,
  }))
);
const StudentTimetableView = lazy(() =>
  import("@/features/timetable/StudentTimetableView").then((m) => ({ default: m.StudentTimetableView }))
);
const StudentExaminationsView = lazy(() =>
  import("@/features/examinations/StudentExaminationsView").then((m) => ({
    default: m.StudentExaminationsView,
  }))
);
const StudentResultsView = lazy(() =>
  import("@/features/results/StudentResultsView").then((m) => ({ default: m.StudentResultsView }))
);
const StudentNoticesAndEventsView = lazy(() =>
  import("@/features/notices/StudentNoticesAndEventsView").then((m) => ({
    default: m.StudentNoticesAndEventsView,
  }))
);
const StudentAssignmentsView = lazy(() =>
  import("@/features/assignments/StudentAssignmentsView").then((m) => ({
    default: m.StudentAssignmentsView,
  }))
);
const StudentAssignmentDetailView = lazy(() =>
  import("@/features/assignments/StudentAssignmentDetailView").then((m) => ({
    default: m.StudentAssignmentDetailView,
  }))
);
const StudentFeesView = lazy(() =>
  import("@/features/fees/StudentFeesView").then((m) => ({ default: m.StudentFeesView }))
);
const StudentNotificationsView = lazy(() =>
  import("@/features/notifications/StudentNotificationsView").then((m) => ({
    default: m.StudentNotificationsView,
  }))
);
const StudentProfileView = lazy(() =>
  import("@/features/common/StudentProfileView").then((m) => ({ default: m.StudentProfileView }))
);
const ProfileAndSettingsView = lazy(() =>
  import("@/features/common/ProfileSettingsView").then((m) => ({
    default: m.ProfileAndSettingsView,
  }))
);

const TeacherDashboardView = lazy(() =>
  import("@/features/dashboard/TeacherDashboardView").then((m) => ({ default: m.TeacherDashboardView }))
);
const TeacherSubjectsView = lazy(() =>
  import("@/features/teachers/TeacherSubjectsView").then((m) => ({ default: m.TeacherSubjectsView }))
);
const TeacherClassesView = lazy(() =>
  import("@/features/teachers/TeacherClassesView").then((m) => ({ default: m.TeacherClassesView }))
);
const TeacherSectionRosterView = lazy(() =>
  import("@/features/teachers/TeacherSectionRosterView").then((m) => ({
    default: m.TeacherSectionRosterView,
  }))
);
const TeacherTimetableView = lazy(() =>
  import("@/features/timetable/TeacherTimetableView").then((m) => ({ default: m.TeacherTimetableView }))
);
const TeacherAttendanceHistoryView = lazy(() =>
  import("@/features/attendance/TeacherAttendanceHistoryView").then((m) => ({
    default: m.TeacherAttendanceHistoryView,
  }))
);
const TeacherAttendanceMarkView = lazy(() =>
  import("@/features/attendance/TeacherAttendanceMarkView").then((m) => ({
    default: m.TeacherAttendanceMarkView,
  }))
);
const TeacherAttendanceReportsView = lazy(() =>
  import("@/features/attendance/TeacherAttendanceReportsView").then((m) => ({
    default: m.TeacherAttendanceReportsView,
  }))
);
const TeacherAssignmentsView = lazy(() =>
  import("@/features/assignments/TeacherAssignmentsView").then((m) => ({
    default: m.TeacherAssignmentsView,
  }))
);
const TeacherNewAssignmentView = lazy(() =>
  import("@/features/assignments/TeacherNewAssignmentView").then((m) => ({
    default: m.TeacherNewAssignmentView,
  }))
);
const TeacherAssignmentDetailView = lazy(() =>
  import("@/features/assignments/TeacherAssignmentDetailView").then((m) => ({
    default: m.TeacherAssignmentDetailView,
  }))
);
const TeacherNoticesView = lazy(() =>
  import("@/features/notices/TeacherNoticesView").then((m) => ({ default: m.TeacherNoticesView }))
);
const TeacherInternalMarksView = lazy(() =>
  import("@/features/results/TeacherInternalMarksView").then((m) => ({
    default: m.TeacherInternalMarksView,
  }))
);
const TeacherProfileView = lazy(() =>
  import("@/features/common/TeacherProfileView").then((m) => ({ default: m.TeacherProfileView }))
);

const AdminDashboardView = lazy(() =>
  import("@/features/dashboard/AdminDashboardView").then((m) => ({ default: m.AdminDashboardView }))
);
const AdminUsersView = lazy(() =>
  import("@/features/users/AdminUsersView").then((m) => ({ default: m.AdminUsersView }))
);
const AdminStudentsView = lazy(() =>
  import("@/features/students/AdminStudentsView").then((m) => ({ default: m.AdminStudentsView }))
);
const AdminNewStudentView = lazy(() =>
  import("@/features/students/AdminNewStudentView").then((m) => ({ default: m.AdminNewStudentView }))
);
const AdminTeachersView = lazy(() =>
  import("@/features/teachers/AdminTeachersView").then((m) => ({ default: m.AdminTeachersView }))
);
const AdminTeacherAssignmentsView = lazy(() =>
  import("@/features/teachers/AdminTeacherAssignmentsView").then((m) => ({
    default: m.AdminTeacherAssignmentsView,
  }))
);
const AdminDepartmentsView = lazy(() =>
  import("@/features/academics/AdminDepartmentsView").then((m) => ({ default: m.AdminDepartmentsView }))
);
const AdminCoursesAndYearsView = lazy(() =>
  import("@/features/academics/AdminCoursesAndYearsView").then((m) => ({
    default: m.AdminCoursesAndYearsView,
  }))
);
const AdminSectionsAndSemestersView = lazy(() =>
  import("@/features/academics/AdminSectionsAndSemestersView").then((m) => ({
    default: m.AdminSectionsAndSemestersView,
  }))
);
const AdminSubjectsView = lazy(() =>
  import("@/features/academics/AdminSubjectsView").then((m) => ({ default: m.AdminSubjectsView }))
);
const AdminTimetableView = lazy(() =>
  import("@/features/timetable/AdminTimetableView").then((m) => ({ default: m.AdminTimetableView }))
);
const AdminAttendanceMonitorView = lazy(() =>
  import("@/features/attendance/AdminAttendanceMonitorView").then((m) => ({
    default: m.AdminAttendanceMonitorView,
  }))
);
const AdminExaminationsView = lazy(() =>
  import("@/features/examinations/AdminExaminationsView").then((m) => ({
    default: m.AdminExaminationsView,
  }))
);
const AdminResultsView = lazy(() =>
  import("@/features/results/AdminResultsView").then((m) => ({ default: m.AdminResultsView }))
);
const AdminNoticesView = lazy(() =>
  import("@/features/notices/AdminNoticesView").then((m) => ({ default: m.AdminNoticesView }))
);
const AdminAssignmentsView = lazy(() =>
  import("@/features/assignments/AdminAssignmentsView").then((m) => ({
    default: m.AdminAssignmentsView,
  }))
);
const AdminFeesView = lazy(() =>
  import("@/features/fees/AdminFeesView").then((m) => ({ default: m.AdminFeesView }))
);
const AdminEventsView = lazy(() =>
  import("@/features/events/AdminEventsView").then((m) => ({ default: m.AdminEventsView }))
);
const AdminReportsView = lazy(() =>
  import("@/features/reports/AdminReportsView").then((m) => ({ default: m.AdminReportsView }))
);
const AdminAuditLogsView = lazy(() =>
  import("@/features/reports/AdminAuditLogsView").then((m) => ({ default: m.AdminAuditLogsView }))
);
const AdminSettingsView = lazy(() =>
  import("@/features/academics/AdminSettingsView").then((m) => ({ default: m.AdminSettingsView }))
);

function RouteLoadingFallback() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <div className="h-7 w-7 animate-spin rounded-full border-4 border-primary/20 border-t-primary" />
    </div>
  );
}

function ProtectedPortalLayout({ allowedRoles }: { allowedRoles: UserRole[] }) {
  return (
    <RoleGuard allowedRoles={allowedRoles}>
      <AppShell>
        <Suspense fallback={<RouteLoadingFallback />}>
          <Outlet />
        </Suspense>
      </AppShell>
    </RoleGuard>
  );
}

export function App() {
  return (
    <AppProviders>
      <Suspense fallback={<RouteLoadingFallback />}>
        <Routes>
          <Route path="/" element={<HomeRedirectView />} />
          <Route path="/login" element={<LoginFormView />} />
          <Route path="/forgot-password" element={<ForgotPasswordView />} />
          <Route path="/unauthorized" element={<UnauthorizedView />} />
          <Route path="/account-disabled" element={<AccountDisabledView />} />

          {/* Student Portal */}
          <Route path="/student" element={<ProtectedPortalLayout allowedRoles={["student"]} />}>
            <Route index element={<Navigate to="/student/dashboard" replace />} />
            <Route path="dashboard" element={<StudentDashboardView />} />
            <Route path="attendance" element={<StudentAttendanceView />} />
            <Route path="attendance/:subjectId" element={<StudentSubjectAttendanceView />} />
            <Route path="timetable" element={<StudentTimetableView />} />
            <Route path="examinations" element={<StudentExaminationsView />} />
            <Route path="results" element={<StudentResultsView />} />
            <Route path="notices" element={<StudentNoticesAndEventsView />} />
            <Route path="assignments" element={<StudentAssignmentsView />} />
            <Route path="assignments/:assignmentId" element={<StudentAssignmentDetailView />} />
            <Route path="fees" element={<StudentFeesView />} />
            <Route path="notifications" element={<StudentNotificationsView />} />
            <Route path="profile" element={<StudentProfileView />} />
            <Route path="settings" element={<ProfileAndSettingsView mode="settings" />} />
          </Route>

          {/* Teacher Portal */}
          <Route path="/teacher" element={<ProtectedPortalLayout allowedRoles={["teacher"]} />}>
            <Route index element={<Navigate to="/teacher/dashboard" replace />} />
            <Route path="dashboard" element={<TeacherDashboardView />} />
            <Route path="subjects" element={<TeacherSubjectsView />} />
            <Route path="classes" element={<TeacherClassesView />} />
            <Route path="classes/:sectionId" element={<TeacherSectionRosterView />} />
            <Route path="timetable" element={<TeacherTimetableView />} />
            <Route path="attendance" element={<TeacherAttendanceHistoryView />} />
            <Route path="attendance/mark" element={<TeacherAttendanceMarkView />} />
            <Route path="attendance/reports" element={<TeacherAttendanceReportsView />} />
            <Route path="assignments" element={<TeacherAssignmentsView />} />
            <Route path="assignments/new" element={<TeacherNewAssignmentView />} />
            <Route path="assignments/:assignmentId" element={<TeacherAssignmentDetailView />} />
            <Route path="results" element={<TeacherInternalMarksView />} />
            <Route path="notices" element={<TeacherNoticesView />} />
            <Route path="profile" element={<TeacherProfileView />} />
            <Route path="settings" element={<ProfileAndSettingsView mode="settings" />} />
          </Route>

          {/* Administrator Portal */}
          <Route path="/admin" element={<ProtectedPortalLayout allowedRoles={["admin"]} />}>
            <Route index element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="dashboard" element={<AdminDashboardView />} />
            <Route path="users" element={<AdminUsersView />} />
            <Route path="students" element={<AdminStudentsView />} />
            <Route path="students/new" element={<AdminNewStudentView />} />
            <Route path="teachers" element={<AdminTeachersView />} />
            <Route path="teacher-assignments" element={<AdminTeacherAssignmentsView />} />
            <Route path="departments" element={<AdminDepartmentsView />} />
            <Route path="courses" element={<AdminCoursesAndYearsView />} />
            <Route path="academic-years" element={<AdminCoursesAndYearsView />} />
            <Route path="semesters" element={<AdminSectionsAndSemestersView />} />
            <Route path="sections" element={<AdminSectionsAndSemestersView />} />
            <Route path="subjects" element={<AdminSubjectsView />} />
            <Route path="timetable" element={<AdminTimetableView />} />
            <Route path="attendance" element={<AdminAttendanceMonitorView />} />
            <Route path="examinations" element={<AdminExaminationsView />} />
            <Route path="results" element={<AdminResultsView />} />
            <Route path="notices" element={<AdminNoticesView />} />
            <Route path="assignments" element={<AdminAssignmentsView />} />
            <Route path="fees" element={<AdminFeesView />} />
            <Route path="events" element={<AdminEventsView />} />
            <Route path="reports" element={<AdminReportsView />} />
            <Route path="audit-logs" element={<AdminAuditLogsView />} />
            <Route path="settings" element={<AdminSettingsView />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </AppProviders>
  );
}
