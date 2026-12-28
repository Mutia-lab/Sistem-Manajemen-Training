import assert from "node:assert";
import { addDays, format } from "date-fns";

console.log("=== RUNNING BUSINESS RULES VERIFICATION TESTS ===");

// 1. Test 14-day duration rule and inclusive end_date calculation
function calculateEndDate(startDateStr, durationDays) {
  if (durationDays < 1 || durationDays > 14) {
    throw new Error("Invalid duration: must be between 1 and 14 days.");
  }
  const start = new Date(startDateStr);
  const end = addDays(start, durationDays - 1);
  return format(end, "yyyy-MM-dd");
}

// PRD Example: start date 1 December and duration 14 days means end date 14 December.
const test1 = calculateEndDate("2026-12-01", 14);
assert.strictEqual(test1, "2026-12-14", "14-day batch end_date calculation failed");
console.log("✓ Test 1 Passed: 14-day duration calculation matches PRD exactly (2026-12-01 to 2026-12-14).");

// Start and end on same day (duration 1)
const test2 = calculateEndDate("2026-12-01", 1);
assert.strictEqual(test2, "2026-12-01", "1-day batch end_date calculation failed");
console.log("✓ Test 2 Passed: 1-day batch calculation is day 1 inclusive (2026-12-01).");

// Duration boundary checks
assert.throws(() => calculateEndDate("2026-12-01", 0), /Invalid duration/);
assert.throws(() => calculateEndDate("2026-12-01", 15), /Invalid duration/);
console.log("✓ Test 3 Passed: Duration < 1 or > 14 correctly rejected.");

// 2. Test Manpower Gap Calculations
function calculateManpower(targetHC, actualHC) {
  const minusHC = Math.max(targetHC - actualHC, 0);
  const overCapacityHC = Math.max(actualHC - targetHC, 0);
  const fulfillmentRate = targetHC > 0 ? (actualHC / targetHC) * 100 : null;
  return { minusHC, overCapacityHC, fulfillmentRate };
}

const mp1 = calculateManpower(12, 5);
assert.strictEqual(mp1.minusHC, 7);
assert.strictEqual(mp1.overCapacityHC, 0);
console.log("✓ Test 4 Passed: Manpower shortage calculation (Target 12, Actual 5 => Shortage 7).");

const mp2 = calculateManpower(10, 12);
assert.strictEqual(mp2.minusHC, 0);
assert.strictEqual(mp2.overCapacityHC, 2);
console.log("✓ Test 5 Passed: Over-capacity calculation (Target 10, Actual 12 => Over capacity 2).");

const mp3 = calculateManpower(0, 0);
assert.strictEqual(mp3.fulfillmentRate, null);
console.log("✓ Test 6 Passed: Target zero correctly produces N/A without division by zero.");

// 3. Test Attendance Rate Denominator
function calculateAttendanceRate(records) {
  const presentOrLate = records.filter(r => r.status === "present" || r.status === "late").length;
  // Exclude off_day and holiday from eligible scheduled
  const eligible = records.filter(r => r.status !== "off_day" && r.status !== "holiday").length;
  return eligible > 0 ? (presentOrLate / eligible) * 100 : 0;
}

const sampleAttendance = [
  { status: "present" },
  { status: "present" },
  { status: "late" },
  { status: "absent" },
  { status: "sick" },
  { status: "off_day" },
  { status: "holiday" },
];
// Total: 7 records. Eligible: 7 - 2 = 5. Present + Late: 3. Rate: 3 / 5 * 100 = 60%.
const rate = calculateAttendanceRate(sampleAttendance);
assert.strictEqual(rate, 60);
console.log("✓ Test 7 Passed: Attendance rate correctly excludes off_day & holiday from denominator (60%).");

console.log("\nALL 7 CORE BUSINESS RULE TESTS PASSED SUCCESSFULLY!");
