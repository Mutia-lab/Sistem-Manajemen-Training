/**
 * Kalender Libur Nasional & Internasional Resmi Indonesia (Tanggal Merah).
 * - Hari Minggu tidak dihitung (ditangani di utils.ts)
 * - Tanggal Merah (Libur Nasional & Internasional resmi di Indonesia) tidak dihitung
 * - Cuti Bersama TETAP MASUK (tidak dimasukkan ke daftar libur)
 * - Mendukung sinkronisasi live dari API Kalender Indonesia (/api/holidays)
 */

const BUILTIN_NATIONAL_HOLIDAYS: Record<string, string> = {
  // 2025 (Libur Nasional, tanpa Cuti Bersama)
  "2025-01-01": "Tahun Baru 2025 Masehi",
  "2025-01-27": "Isra Mikraj Nabi Muhammad SAW",
  "2025-01-29": "Tahun Baru Imlek 2576 Kongzili",
  "2025-03-29": "Hari Suci Nyepi (Tahun Baru Saka 1947)",
  "2025-03-31": "Hari Raya Idul Fitri 1446 Hijriah",
  "2025-04-01": "Hari Raya Idul Fitri 1446 Hijriah",
  "2025-04-18": "Wafat Yesus Kristus",
  "2025-04-20": "Kebangkitan Yesus Kristus (Paskah)",
  "2025-05-01": "Hari Buruh Internasional",
  "2025-05-12": "Hari Raya Waisak 2569 BE",
  "2025-05-29": "Kenaikan Yesus Kristus",
  "2025-06-01": "Hari Lahir Pancasila",
  "2025-06-06": "Hari Raya Idul Adha 1446 Hijriah",
  "2025-06-27": "1 Muharam Tahun Baru Islam 1447 Hijriah",
  "2025-08-17": "Hari Proklamasi Kemerdekaan RI",
  "2025-09-05": "Maulid Nabi Muhammad SAW",
  "2025-12-25": "Kelahiran Yesus Kristus (Natal)",

  // 2026 (Libur Nasional, tanpa Cuti Bersama)
  "2026-01-01": "Tahun Baru 2026 Masehi",
  "2026-01-16": "Isra Mikraj Nabi Muhammad SAW",
  "2026-02-17": "Tahun Baru Imlek 2577 Kongzili",
  "2026-03-19": "Hari Suci Nyepi (Tahun Baru Saka 1948)",
  "2026-03-20": "Hari Raya Idul Fitri 1447 Hijriah",
  "2026-03-21": "Hari Raya Idul Fitri 1447 Hijriah",
  "2026-04-03": "Wafat Yesus Kristus",
  "2026-04-05": "Kebangkitan Yesus Kristus (Paskah)",
  "2026-05-01": "Hari Buruh Internasional",
  "2026-05-14": "Kenaikan Yesus Kristus",
  "2026-05-27": "Hari Raya Idul Adha 1447 Hijriah",
  "2026-05-31": "Hari Raya Waisak 2570 BE",
  "2026-06-01": "Hari Lahir Pancasila",
  "2026-06-16": "1 Muharam Tahun Baru Islam 1448 Hijriah",
  "2026-08-17": "Hari Proklamasi Kemerdekaan RI",
  "2026-08-25": "Maulid Nabi Muhammad SAW",
  "2026-12-25": "Kelahiran Yesus Kristus (Natal)",

  // 2027 (Libur Nasional, tanpa Cuti Bersama)
  "2027-01-01": "Tahun Baru 2027 Masehi",
  "2027-01-05": "Isra Mikraj Nabi Muhammad SAW",
  "2027-02-06": "Tahun Baru Imlek 2578 Kongzili",
  "2027-03-09": "Hari Suci Nyepi (Tahun Baru Saka 1949)",
  "2027-03-10": "Hari Raya Idul Fitri 1448 Hijriah",
  "2027-03-11": "Hari Raya Idul Fitri 1448 Hijriah",
  "2027-03-26": "Wafat Yesus Kristus",
  "2027-03-28": "Kebangkitan Yesus Kristus (Paskah)",
  "2027-05-01": "Hari Buruh Internasional",
  "2027-05-06": "Kenaikan Yesus Kristus",
  "2027-05-17": "Hari Raya Idul Adha 1448 Hijriah",
  "2027-05-20": "Hari Raya Waisak 2571 BE",
  "2027-06-01": "Hari Lahir Pancasila",
  "2027-06-06": "1 Muharam Tahun Baru Islam 1449 Hijriah",
  "2027-08-17": "Hari Proklamasi Kemerdekaan RI",
  "2027-08-15": "Maulid Nabi Muhammad SAW",
  "2027-12-25": "Kelahiran Yesus Kristus (Natal)",
};

const holidayMap = new Map<string, string>(Object.entries(BUILTIN_NATIONAL_HOLIDAYS));
const syncedYears = new Set<number>();
const pendingYearFetches = new Map<number, Promise<void>>();

export function normalizeIsoDateStr(raw: string): string | null {
  const clean = raw.trim().split("T")[0];
  const parts = clean.split("-");
  if (parts.length !== 3) return null;
  const y = parts[0].padStart(4, "0");
  const m = parts[1].padStart(2, "0");
  const d = parts[2].padStart(2, "0");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(`${y}-${m}-${d}`)) return null;
  return `${y}-${m}-${d}`;
}

export function isIndonesianNationalHoliday(dateStr: string): boolean {
  const norm = normalizeIsoDateStr(dateStr);
  if (!norm) return false;
  return holidayMap.has(norm);
}

export function getIndonesianHolidayName(dateStr: string): string | null {
  const norm = normalizeIsoDateStr(dateStr);
  if (!norm) return null;
  return holidayMap.get(norm) || null;
}

export function getBuiltinHolidaysForYear(year: number): { date: string; name: string }[] {
  const prefix = `${year}-`;
  return Object.entries(BUILTIN_NATIONAL_HOLIDAYS)
    .filter(([date]) => date.startsWith(prefix))
    .map(([date, name]) => ({ date, name }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export async function syncIndonesianHolidays(years?: number[]): Promise<void> {
  const currentYear = new Date().getFullYear();
  const targetYears =
    years && years.length > 0 ? years : [currentYear, currentYear + 1];

  await Promise.all(
    targetYears.map(async (year) => {
      if (syncedYears.has(year)) return;
      const existingPromise = pendingYearFetches.get(year);
      if (existingPromise) {
        await existingPromise;
        return;
      }

      const fetchPromise = (async () => {
        try {
          const url =
            typeof window !== "undefined"
              ? `/api/holidays?year=${year}`
              : `https://api-harilibur.vercel.app/api?year=${year}`;
          const res = await fetch(url, { cache: "no-store" });
          if (!res.ok) return;
          const data = await res.json();

          // Handle both /api/holidays ({ holidays: [...] }) and raw api-harilibur array
          const list: any[] = Array.isArray(data)
            ? data
            : Array.isArray(data?.holidays)
            ? data.holidays
            : [];

          list.forEach((item: any) => {
            const name = String(item.name || item.holiday_name || "").trim();
            const isNational =
              typeof item.is_national_holiday === "boolean"
                ? item.is_national_holiday
                : true;
            // Cuti Bersama tetap masuk (hanya tanggal merah / libur nasional resmi)
            if (!isNational || /cuti\s*bersama/i.test(name)) return;
            const norm = normalizeIsoDateStr(String(item.date || item.holiday_date || ""));
            if (norm) {
              holidayMap.set(norm, name || "Hari Libur Nasional");
            }
          });
          syncedYears.add(year);
        } catch {
          // Gunakan data built-in jika API eksternal tidak dapat dijangkau
        } finally {
          pendingYearFetches.delete(year);
        }
      })();

      pendingYearFetches.set(year, fetchPromise);
      await fetchPromise;
    })
  );
}
