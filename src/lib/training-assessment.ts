/**
 * Helper untuk menyimpan, membaca, dan menghitung penilaian Pelatihan:
 * 1. Attitude: Coachability, Inisiatif, Teamwork, Etika, Tanggung Jawab
 * 2. Performa: Pemahaman SOP, Ketelitian, Manajemen Waktu, Problem Solving,
 *              Negosiasi, Komunikasi, Komputerisasi Dasar
 * 3. Absensi: dihitung otomatis dari tabel attendance (Presensi Harian)
 */

export const ATTITUDE_ASPECTS = [
  { key: "coachability", label: "Coachability" },
  { key: "inisiatif", label: "Inisiatif" },
  { key: "teamwork", label: "Teamwork" },
  { key: "etika", label: "Etika" },
  { key: "tanggung_jawab", label: "Tanggung Jawab" },
] as const;

export const PERFORMA_ASPECTS = [
  { key: "pemahaman_sop", label: "Pemahaman SOP" },
  { key: "ketelitian", label: "Ketelitian" },
  { key: "manajemen_waktu", label: "Manajemen Waktu" },
  { key: "problem_solving", label: "Problem Solving" },
  { key: "negosiasi", label: "Negosiasi" },
  { key: "komunikasi", label: "Komunikasi" },
  { key: "komputerisasi_dasar", label: "Komputerisasi Dasar" },
] as const;

export type AttitudeKey = (typeof ATTITUDE_ASPECTS)[number]["key"];
export type PerformaKey = (typeof PERFORMA_ASPECTS)[number]["key"];

export type AspectScores<K extends string> = Partial<Record<K, number>>;

export interface TrainingAssessment {
  attitude: AspectScores<AttitudeKey>;
  performa: AspectScores<PerformaKey>;
}

export interface AttendanceBreakdown {
  score: number | null;
  present: number;
  late: number;
  absent: number;
  sick: number;
  leave: number;
  permission: number;
  offDay: number;
  workingDays: number;
  attendedDays: number;
}

const ASSESS_REGEX = /<!--assess:([\s\S]*?)-->/;

export function stripAssessmentTag(notes: string | null | undefined): string {
  if (!notes) return "";
  return notes.replace(ASSESS_REGEX, "").trim();
}

export function decodeTrainingAssessment(notes: string | null | undefined): {
  assessment: TrainingAssessment;
  cleanNotes: string;
} {
  if (!notes) {
    return { assessment: { attitude: {}, performa: {} }, cleanNotes: "" };
  }

  const match = notes.match(ASSESS_REGEX);
  const cleanNotes = stripAssessmentTag(notes);

  if (match) {
    try {
      const parsed = JSON.parse(match[1]);
      return {
        assessment: {
          attitude: parsed?.attitude && typeof parsed.attitude === "object" ? parsed.attitude : {},
          performa: parsed?.performa && typeof parsed.performa === "object" ? parsed.performa : {},
        },
        cleanNotes,
      };
    } catch {
      // ignore invalid JSON
    }
  }

  return { assessment: { attitude: {}, performa: {} }, cleanNotes };
}

export function encodeTrainingAssessment(
  existingNotes: string | null | undefined,
  assessment: TrainingAssessment
): string {
  const base = stripAssessmentTag(existingNotes);
  const sanitizeMap = <K extends string>(
    src: AspectScores<K>,
    keys: readonly { key: K }[]
  ): AspectScores<K> => {
    const out: AspectScores<K> = {};
    keys.forEach(({ key }) => {
      const val = src[key];
      if (typeof val === "number" && !Number.isNaN(val)) {
        out[key] = Math.min(100, Math.max(0, Math.round(val * 10) / 10));
      }
    });
    return out;
  };

  const cleanPayload: TrainingAssessment = {
    attitude: sanitizeMap(assessment.attitude || {}, ATTITUDE_ASPECTS),
    performa: sanitizeMap(assessment.performa || {}, PERFORMA_ASPECTS),
  };

  const hasValues =
    Object.keys(cleanPayload.attitude).length > 0 ||
    Object.keys(cleanPayload.performa).length > 0;

  if (!hasValues) return base;

  const tag = `<!--assess:${JSON.stringify(cleanPayload)}-->`;
  return base ? `${base} ${tag}` : tag;
}

export function preserveAssessmentTag(
  newNotes: string | null | undefined,
  previousRawNotes: string | null | undefined
): string | null {
  const match = (previousRawNotes || "").match(ASSESS_REGEX);
  const cleanNew = stripAssessmentTag(newNotes);
  if (!match) return cleanNew || null;
  return cleanNew ? `${cleanNew} ${match[0]}` : match[0];
}

export function computeAspectAverage<K extends string>(
  scores: AspectScores<K>,
  aspects: readonly { key: K }[]
): number | null {
  const values: number[] = [];
  aspects.forEach(({ key }) => {
    const v = scores[key];
    if (typeof v === "number" && !Number.isNaN(v)) {
      values.push(v);
    }
  });
  if (values.length === 0) return null;
  const avg = values.reduce((sum, v) => sum + v, 0) / values.length;
  return Math.round(avg * 10) / 10;
}

export function computeAttendanceScore(
  records: { status: string }[]
): AttendanceBreakdown {
  let present = 0;
  let late = 0;
  let absent = 0;
  let sick = 0;
  let leave = 0;
  let permission = 0;
  let offDay = 0;

  records.forEach((r) => {
    switch (r.status) {
      case "present":
        present++;
        break;
      case "late":
        late++;
        break;
      case "absent":
        absent++;
        break;
      case "sick":
        sick++;
        break;
      case "leave":
        leave++;
        break;
      case "permission":
        permission++;
        break;
      case "off_day":
      case "holiday":
        offDay++;
        break;
    }
  });

  const workingDays = present + late + absent + sick + leave + permission;
  const attendedDays = present + late;
  const score =
    workingDays > 0 ? Math.round((attendedDays / workingDays) * 1000) / 10 : null;

  return {
    score,
    present,
    late,
    absent,
    sick,
    leave,
    permission,
    offDay,
    workingDays,
    attendedDays,
  };
}
