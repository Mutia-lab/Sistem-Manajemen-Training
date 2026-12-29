import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { getActiveLocale } from "@/lib/i18n/types";
import { isIndonesianNationalHoliday } from "@/lib/indonesian-holidays";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

function getDateLocaleTag(): string {
  const loc = getActiveLocale();
  if (loc === "zh") return "zh-CN";
  return "id-ID";
}

export function formatDate(dateString: string | Date | null | undefined): string {
  if (!dateString) return "-";
  try {
    const d = typeof dateString === "string" ? new Date(dateString) : dateString;
    return d.toLocaleDateString(getDateLocaleTag(), {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return String(dateString);
  }
}

export function formatDateTime(dateString: string | Date | null | undefined): string {
  if (!dateString) return "-";
  try {
    const d = typeof dateString === "string" ? new Date(dateString) : dateString;
    return d.toLocaleString(getDateLocaleTag(), {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return String(dateString);
  }
}

/**
 * Strips zero-width invisible characters from employee ID to ensure clean display
 */
export function cleanEmployeeId(id: string | null | undefined): string {
  if (!id) return "-";
  const clean = id.replace(/[\u200B-\u200D\uFEFF]/g, "").trim();
  return clean || "-";
}

export function formatEmployeeId(id: string | null | undefined): string {
  return cleanEmployeeId(id);
}

/**
 * Comparator untuk mengurutkan karyawan berdasarkan Employee ID dari paling besar ke paling kecil.
 * Karyawan tanpa Employee ID ("-") ditempatkan di bagian paling bawah.
 */
export function compareEmployeeIdDesc(
  empIdA: string | null | undefined,
  nameA: string,
  empIdB: string | null | undefined,
  nameB: string
): number {
  const idA = cleanEmployeeId(empIdA);
  const idB = cleanEmployeeId(empIdB);
  const emptyA = idA === "-";
  const emptyB = idB === "-";
  if (emptyA !== emptyB) return emptyA ? 1 : -1;
  if (!emptyA && !emptyB) {
    const cmp = idB.localeCompare(idA, undefined, {
      numeric: true,
      sensitivity: "base",
    });
    if (cmp !== 0) return cmp;
  }
  return nameA.localeCompare(nameB);
}

/**
 * Urutan prioritas tampilan karyawan di semua menu (dari atas ke bawah):
 * 0. Tandem (tandem / tandem_recommended / tandem_not_recommended / backup_bayangan)
 * 1. Lainnya (dalam pelatihan / free agent / menunggu evaluasi / dll)
 * 2. Lulus Training (passed / lulus)
 * 3. Mengulang Batch (repeat_batch)
 * 4. Tidak Lulus Training (failed)
 * 5. Mengundurkan Diri (resigned / withdrawn)
 */
export function getEmployeeStatusOrderRank(params: {
  employment_status?: string | null;
  training_status?: string | null;
  final_result?: string | null;
  assignment_type?: string | null;
}): number {
  const emp = (params.employment_status || "").toLowerCase();
  const ts = (params.training_status || "").toLowerCase();
  const fr = (params.final_result || "").toLowerCase();
  const at = (params.assignment_type || "").toLowerCase();

  if (fr === "resigned" || ts === "withdrawn" || emp === "resigned") {
    return 5;
  }
  if (fr === "failed") {
    return 4;
  }
  if (fr === "repeat_batch" || emp === "repeat_batch") {
    return 3;
  }
  if (fr === "passed" || at === "lulus") {
    return 2;
  }
  if (
    ts === "tandem" ||
    fr === "tandem" ||
    fr === "tandem_recommended" ||
    fr === "tandem_not_recommended" ||
    at === "tandem" ||
    at === "backup_bayangan"
  ) {
    return 0;
  }
  return 1;
}

/**
 * Resolves the effective training status and final result.
 * If final result or outcome notes indicate tandem and the agent has not yet passed,
 * training status will also be 'tandem', and final result remains 'tandem' or 'tandem_recommended'/'tandem_not_recommended'.
 */
export function resolveTrainingOutcome(
  status: string | null | undefined,
  result: string | null | undefined,
  notes: string | null | undefined
): { training_status: string; final_result: string } {
  let effectiveResult = result || "pending";
  let effectiveStatus = status || "in_training";
  const lowerNotes = (notes || "").toLowerCase();

  // If notes indicate tandem fallback
  if (lowerNotes.includes("[tandem: direkomendasikan]")) {
    effectiveResult = "tandem_recommended";
  } else if (lowerNotes.includes("[tandem: belum direkomendasikan]")) {
    effectiveResult = "tandem_not_recommended";
  } else if (lowerNotes.includes("[tandem]") && effectiveResult !== "passed") {
    effectiveResult = "tandem";
  }

  // If final result is tandem (or notes say tandem while not passed),
  // training status is also 'tandem' and final result stays tandem
  const isTandem =
    effectiveResult === "tandem" ||
    effectiveResult === "tandem_recommended" ||
    effectiveResult === "tandem_not_recommended" ||
    (lowerNotes.includes("tandem") && effectiveResult !== "passed" && effectiveResult !== "failed" && effectiveResult !== "resigned");

  if (isTandem) {
    effectiveStatus = "tandem";
    if (effectiveResult === "passed" || effectiveResult === "pending") {
      effectiveResult = lowerNotes.includes("belum") ? "tandem_not_recommended" : "tandem_recommended";
    }
  }

  return {
    training_status: effectiveStatus,
    final_result: effectiveResult,
  };
}

/**
 * Menghitung tanggal selesai pelatihan (end_date) berdasarkan hari efektif masuk (default 14 hari).
 * Sesuai ketentuan:
 * 1. Hari Minggu (Sunday) TIDAK DIHITUNG / libur.
 * 2. Hari izin sakit atau izin 1 hari full TIDAK DIHITUNG ke dalam masa pelatihan 14 hari.
 *
 * @param startDate Tanggal mulai pelatihan (YYYY-MM-DD atau Date)
 * @param effectiveDays Jumlah hari efektif masuk yang harus dipenuhi (default: 14)
 * @param options Opsi pengecualian tanggal atau tambahan hari izin/sakit
 */
export function calculateTrainingEndDate(
  startDate: string | Date | null | undefined,
  effectiveDays: number = 14,
  options?: {
    excludedDates?: (string | Date)[];
    additionalExcludedDays?: number;
  }
): string {
  if (!startDate || effectiveDays < 1) return "-";
  try {
    let y: number, m: number, d: number;
    if (typeof startDate === "string") {
      const parts = startDate.split("T")[0].split("-").map(Number);
      y = parts[0];
      m = parts[1];
      d = parts[2];
    } else {
      y = startDate.getFullYear();
      m = startDate.getMonth() + 1;
      d = startDate.getDate();
    }

    const curr = new Date(y, m - 1, d);
    if (isNaN(curr.getTime())) return "-";

    const excludedDates = options?.excludedDates || [];
    const additionalExcludedDays = options?.additionalExcludedDays || 0;

    const excludedSet = new Set(
      excludedDates.map((ex) => {
        if (typeof ex === "string") return ex.split("T")[0];
        const ey = ex.getFullYear();
        const em = String(ex.getMonth() + 1).padStart(2, "0");
        const ed = String(ex.getDate()).padStart(2, "0");
        return `${ey}-${em}-${ed}`;
      })
    );

    let effectiveCount = 0;
    let extraExcludedRemaining = additionalExcludedDays;
    let finalDateStr = "";

    // Loop maksimal 120 hari untuk mencegah infinite loop
    let loopGuard = 0;
    while (effectiveCount < effectiveDays && loopGuard < 120) {
      loopGuard++;
      const dayOfWeek = curr.getDay(); // 0 = Sunday
      const cy = curr.getFullYear();
      const cm = String(curr.getMonth() + 1).padStart(2, "0");
      const cd = String(curr.getDate()).padStart(2, "0");
      const dateStr = `${cy}-${cm}-${cd}`;

      // Hari Minggu TIDAK DIHITUNG
      if (dayOfWeek === 0) {
        curr.setDate(curr.getDate() + 1);
        continue;
      }

      // Tanggal Merah (Libur Nasional & Internasional Indonesia) TIDAK DIHITUNG
      // Cuti Bersama tetap masuk (tidak masuk daftar isIndonesianNationalHoliday)
      if (isIndonesianNationalHoliday(dateStr)) {
        curr.setDate(curr.getDate() + 1);
        continue;
      }

      // Hari izin sakit / izin penuh yang spesifik TIDAK DIHITUNG
      if (excludedSet.has(dateStr)) {
        curr.setDate(curr.getDate() + 1);
        continue;
      }

      // Hari izin sakit / izin penuh tambahan TIDAK DIHITUNG
      if (extraExcludedRemaining > 0) {
        extraExcludedRemaining--;
        curr.setDate(curr.getDate() + 1);
        continue;
      }

      // Hari masuk efektif bertambah
      effectiveCount++;
      if (effectiveCount === effectiveDays) {
        finalDateStr = dateStr;
        break;
      }

      curr.setDate(curr.getDate() + 1);
    }

    return finalDateStr || "-";
  } catch {
    return "-";
  }
}

/**
 * Memberikan ringkasan rincian periode pelatihan (tanggal mulai, selesai, jumlah hari Minggu dilewati, dan total hari kalender).
 */
export function getTrainingScheduleBreakdown(
  startDate: string | Date | null | undefined,
  effectiveDays: number = 14,
  options?: {
    excludedDates?: (string | Date)[];
    additionalExcludedDays?: number;
  }
): {
  startDate: string;
  endDate: string;
  effectiveDays: number;
  sundaysCount: number;
  holidaysCount: number;
  excludedCount: number;
  totalCalendarDays: number;
} {
  const endDate = calculateTrainingEndDate(startDate, effectiveDays, options);
  if (endDate === "-" || !startDate) {
    return {
      startDate: "-",
      endDate: "-",
      effectiveDays: effectiveDays || 14,
      sundaysCount: 0,
      holidaysCount: 0,
      excludedCount: 0,
      totalCalendarDays: 0,
    };
  }

  const startStr = typeof startDate === "string" ? startDate.split("T")[0] : startDate.toISOString().split("T")[0];
  const [sy, sm, sd] = startStr.split("-").map(Number);
  const [ey, em, ed] = endDate.split("-").map(Number);

  const startD = new Date(sy, sm - 1, sd);
  const endD = new Date(ey, em - 1, ed);

  let sundaysCount = 0;
  let holidaysCount = 0;
  const curr = new Date(startD);
  while (curr <= endD) {
    const cy = curr.getFullYear();
    const cm = String(curr.getMonth() + 1).padStart(2, "0");
    const cd = String(curr.getDate()).padStart(2, "0");
    const dateStr = `${cy}-${cm}-${cd}`;
    if (curr.getDay() === 0) {
      sundaysCount++;
    } else if (isIndonesianNationalHoliday(dateStr)) {
      holidaysCount++;
    }
    curr.setDate(curr.getDate() + 1);
  }

  const diffTime = Math.abs(endD.getTime() - startD.getTime());
  const totalCalendarDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
  const excludedCount = (options?.excludedDates?.length || 0) + (options?.additionalExcludedDays || 0);

  return {
    startDate: startStr,
    endDate,
    effectiveDays,
    sundaysCount,
    holidaysCount,
    excludedCount,
    totalCalendarDays,
  };
}

/**
 * Menghitung jumlah hari masuk efektif antara startDate dan endDate
 * (Hari Minggu, Tanggal Merah Libur Nasional, serta tanggal Sakit/Izin tidak dihitung; Cuti Bersama tetap masuk).
 */
export function countEffectiveTrainingDays(
  startDate: string | Date | null | undefined,
  endDate: string | Date | null | undefined,
  additionalExcludedOrOptions:
    | number
    | { additionalExcludedDays?: number; excludedDates?: (string | Date)[] } = 0
): number {
  if (!startDate || !endDate) return 0;
  try {
    const additionalExcludedDays =
      typeof additionalExcludedOrOptions === "number"
        ? additionalExcludedOrOptions
        : additionalExcludedOrOptions?.additionalExcludedDays || 0;
    const excludedSet = new Set<string>(
      typeof additionalExcludedOrOptions === "object" &&
      additionalExcludedOrOptions?.excludedDates
        ? additionalExcludedOrOptions.excludedDates.map((d) =>
            typeof d === "string" ? d.split("T")[0] : d.toISOString().split("T")[0]
          )
        : []
    );

    const startStr =
      typeof startDate === "string"
        ? startDate.split("T")[0]
        : startDate.toISOString().split("T")[0];
    const endStr =
      typeof endDate === "string"
        ? endDate.split("T")[0]
        : endDate.toISOString().split("T")[0];
    const [sy, sm, sd] = startStr.split("-").map(Number);
    const [ey, em, ed] = endStr.split("-").map(Number);

    const startD = new Date(sy, sm - 1, sd);
    const endD = new Date(ey, em - 1, ed);
    if (isNaN(startD.getTime()) || isNaN(endD.getTime()) || endD < startD) {
      return 0;
    }

    let workingDays = 0;
    const curr = new Date(startD);
    let guard = 0;
    while (curr <= endD && guard < 366) {
      guard++;
      const cy = curr.getFullYear();
      const cm = String(curr.getMonth() + 1).padStart(2, "0");
      const cd = String(curr.getDate()).padStart(2, "0");
      const dateStr = `${cy}-${cm}-${cd}`;
      if (
        curr.getDay() !== 0 &&
        !isIndonesianNationalHoliday(dateStr) &&
        !excludedSet.has(dateStr)
      ) {
        workingDays++;
      }
      curr.setDate(curr.getDate() + 1);
    }

    return Math.max(0, workingDays - Math.max(0, additionalExcludedDays || 0));
  } catch {
    return 0;
  }
}
