import fs from "node:fs";
import path from "node:path";
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc, updateDoc } from "firebase/firestore";

/**
 * Firestore Security Rules Test Suite.
 * Requires Firebase Firestore Emulator running on 127.0.0.1:8080:
 *   firebase emulators:exec --only firestore "npx tsx tests/security/firestore.rules.test.ts"
 */
async function runRulesTests() {
  const rulesPath = path.resolve(process.cwd(), "firestore.rules");
  const rules = fs.readFileSync(rulesPath, "utf8");

  const testEnv: RulesTestEnvironment = await initializeTestEnvironment({
    projectId: "college-web-app-rules-test",
    firestore: {
      rules,
      host: "127.0.0.1",
      port: 8080,
    },
  });

  try {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, "users/stu-1"), { uid: "stu-1", role: "student", isActive: true });
      await setDoc(doc(db, "users/stu-2"), { uid: "stu-2", role: "student", isActive: true });
      await setDoc(doc(db, "users/tch-1"), { uid: "tch-1", role: "teacher", isActive: true });
      await setDoc(doc(db, "users/adm-1"), { uid: "adm-1", role: "admin", isActive: true });

      await setDoc(doc(db, "students/stu-1"), { uid: "stu-1", sectionId: "sec-5a" });
      await setDoc(doc(db, "students/stu-2"), { uid: "stu-2", sectionId: "sec-5b" });
      await setDoc(doc(db, "teacherAssignments/tch-1_sec-5a_sub-1"), { teacherUid: "tch-1" });
      await setDoc(doc(db, "teacherSections/tch-1_sec-5a"), { teacherUid: "tch-1" });

      await setDoc(doc(db, "fees/fee-1"), { studentUid: "stu-1", balanceAmount: 1000 });
      await setDoc(doc(db, "fees/fee-2"), { studentUid: "stu-2", balanceAmount: 2000 });
      await setDoc(doc(db, "results/res-unpublished"), { studentUid: "stu-1", isPublished: false });
      await setDoc(doc(db, "results/res-published"), { studentUid: "stu-1", isPublished: true });
    });

    const stu1Db = testEnv.authenticatedContext("stu-1", { role: "student" }).firestore();
    const tch1Db = testEnv.authenticatedContext("tch-1", { role: "teacher" }).firestore();
    const adm1Db = testEnv.authenticatedContext("adm-1", { role: "admin" }).firestore();

    // 1. Student can read own fee, cannot read another student's fee (IDOR prevention)
    await assertSucceeds(getDoc(doc(stu1Db, "fees/fee-1")));
    await assertFails(getDoc(doc(stu1Db, "fees/fee-2")));

    // 2. Student cannot escalate own role in users doc
    await assertFails(updateDoc(doc(stu1Db, "users/stu-1"), { role: "admin" }));

    // 3. Student can read published result, cannot read unpublished draft result
    await assertSucceeds(getDoc(doc(stu1Db, "results/res-published")));
    await assertFails(getDoc(doc(stu1Db, "results/res-unpublished")));

    // 4. Teacher can read assigned section student, cannot read unassigned section student
    await assertSucceeds(getDoc(doc(tch1Db, "students/stu-1")));
    await assertFails(getDoc(doc(tch1Db, "students/stu-2")));

    // 5. Direct attendance writes are blocked from client (must go through Cloud Function)
    await assertFails(setDoc(doc(tch1Db, "attendance/fake-1"), { status: "present" }));

    // 6. Admin can manage academic settings
    await assertSucceeds(
      setDoc(doc(adm1Db, "collegeSettings/main"), { collegeName: "GEC Mosalehosahalli", attendanceThreshold: 75 })
    );

    console.log("All Firestore Security Rules assertions passed.");
  } finally {
    await testEnv.cleanup();
  }
}

runRulesTests().catch((err) => {
  console.error("Firestore Rules test failed:", err);
  process.exit(1);
});

