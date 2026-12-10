import { describe, it, expect } from "vitest";
import {
  camelToSnakeKey,
  mapDomainToRow,
  mapRowToDomain,
  snakeToCamelKey,
} from "@/services/shared/helpers";

describe("Supabase PostgreSQL row mappers", () => {
  it("converts snake_case PostgreSQL columns to camelCase domain fields accurately", () => {
    expect(snakeToCamelKey("student_uid")).toBe("studentUid");
    expect(snakeToCamelKey("photo_url")).toBe("photoURL");
    expect(camelToSnakeKey("photoURL")).toBe("photo_url");
    expect(camelToSnakeKey("attendanceThreshold")).toBe("attendance_threshold");
  });

  it("round-trips domain entities cleanly without dropping fields or acronyms", () => {
    const profile = {
      uid: "stu-1",
      displayName: "Aarav Gowda",
      email: "aarav@gecmh.ac.in",
      role: "student",
      photoURL: "https://example.com/avatar.png",
      isActive: true,
    };

    const sqlRow = mapDomainToRow(profile);
    expect(sqlRow.display_name).toBe("Aarav Gowda");
    expect(sqlRow.photo_url).toBe("https://example.com/avatar.png");
    expect(sqlRow.is_active).toBe(true);

    const restored = mapRowToDomain<typeof profile>(sqlRow);
    expect(restored).toEqual(profile);
  });
});
