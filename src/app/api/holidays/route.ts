import { NextRequest, NextResponse } from "next/server";
import {
  getBuiltinHolidaysForYear,
  normalizeIsoDateStr,
} from "@/lib/indonesian-holidays";

export async function GET(req: NextRequest) {
  const yearParam = req.nextUrl.searchParams.get("year");
  const year = Number(yearParam) || new Date().getFullYear();

  try {
    const res = await fetch(`https://api-harilibur.vercel.app/api?year=${year}`, {
      next: { revalidate: 86400 },
    });
    if (!res.ok) {
      throw new Error(`Holiday API status ${res.status}`);
    }
    const raw = await res.json();
    const holidays = (Array.isArray(raw) ? raw : [])
      .filter((item: any) => {
        const name = String(item?.holiday_name || "");
        // Hanya Libur Nasional (Tanggal Merah); Cuti Bersama tetap masuk
        return item?.is_national_holiday === true && !/cuti\s*bersama/i.test(name);
      })
      .map((item: any) => ({
        date: normalizeIsoDateStr(String(item.holiday_date || "")),
        name: String(item.holiday_name || "Hari Libur Nasional").trim(),
      }))
      .filter((item: { date: string | null; name: string }): item is { date: string; name: string } =>
        Boolean(item.date)
      )
      .sort((a, b) => a.date.localeCompare(b.date));

    return NextResponse.json({ year, source: "api-harilibur", holidays });
  } catch {
    return NextResponse.json({
      year,
      source: "builtin",
      holidays: getBuiltinHolidaysForYear(year),
    });
  }
}
