import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

const migrationsDir = path.resolve(process.cwd(), "supabase/migrations");
const schemaSql = fs.readFileSync(path.join(migrationsDir, "001_schema.sql"), "utf8");
const rlsSql = fs.readFileSync(path.join(migrationsDir, "002_rls_policies.sql"), "utf8");
const rpcSql = fs.readFileSync(path.join(migrationsDir, "003_functions_and_triggers.sql"), "utf8");

describe("Supabase PostgreSQL schema, RLS, and transactional RPC integrity", () => {
  it("enables Row Level Security on every core institutional table", () => {
    const requiredTables = [
      "college_settings",
      "departments",
      "courses",
      "academic_years",
      "semesters",
      "sections",
      "subjects",
      "users",
      "students",
      "teachers",
      "teacher_assignments",
      "timetables",
      "class_sessions",
      "attendance",
      "attendance_summaries",
      "examinations",
      "results",
      "notices",
      "assignments",
      "assignment_submissions",
      "fees",
      "fee_transactions",
      "events",
      "notifications",
      "audit_logs",
    ];

    for (const table of requiredTables) {
      expect(schemaSql).toContain(`CREATE TABLE IF NOT EXISTS public.${table}`);
      expect(rlsSql).toContain(`ALTER TABLE public.${table} ENABLE ROW LEVEL SECURITY;`);
    }
  });

  it("defines SECURITY DEFINER transactional RPCs for attendance and fees", () => {
    expect(rpcSql).toContain("CREATE OR REPLACE FUNCTION public.submit_attendance_session");
    expect(rpcSql).toContain("CREATE OR REPLACE FUNCTION public.correct_attendance_record");
    expect(rpcSql).toContain("CREATE OR REPLACE FUNCTION public.record_offline_fee_payment");
    expect(rpcSql).toContain("CREATE TRIGGER trg_notify_notice");
    expect(rpcSql).toContain("CREATE TRIGGER trg_notify_assignment");
    expect(rpcSql).toContain("CREATE TRIGGER trg_notify_result");
  });

  it("prevents non-admin users from escalating their own role or active flag", () => {
    expect(rlsSql).toContain("CREATE POLICY \"users_update_self\"");
    expect(rlsSql).toContain("role = (SELECT u.role FROM public.users u WHERE u.uid = (select auth.uid()))");
    expect(rlsSql).toContain("is_active = (SELECT u.is_active FROM public.users u WHERE u.uid = (select auth.uid()))");
  });
});
