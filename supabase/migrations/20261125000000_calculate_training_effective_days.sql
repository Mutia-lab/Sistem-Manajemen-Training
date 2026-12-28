-- Migration: Calculate Training Effective Days (14 Hari Masuk)
-- Hari Minggu libur & tidak dihitung, Izin Sakit / Izin Penuh menggeser tanggal selesai

-- 1. Helper function in Postgres to calculate effective training end date
CREATE OR REPLACE FUNCTION public.calculate_training_end_date(
  p_start_date date,
  p_effective_days int DEFAULT 14,
  p_additional_excluded_days int DEFAULT 0
)
RETURNS date
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  v_curr date := p_start_date;
  v_effective_count int := 0;
  v_needed_effective int := GREATEST(1, p_effective_days);
  v_extra_leave_left int := GREATEST(0, p_additional_excluded_days);
BEGIN
  IF p_start_date IS NULL THEN
    RETURN NULL;
  END IF;

  -- Loop forward day by day
  LOOP
    -- Check if Sunday (dow = 0 in PostgreSQL)
    IF EXTRACT(DOW FROM v_curr) = 0 THEN
      -- Sunday is holiday, do not count
      NULL;
    ELSIF v_extra_leave_left > 0 THEN
      -- Sick leave or full-day permission, do not count towards effective days
      v_extra_leave_left := v_extra_leave_left - 1;
    ELSE
      v_effective_count := v_effective_count + 1;
      IF v_effective_count >= v_needed_effective THEN
        RETURN v_curr;
      END IF;
    END IF;

    v_curr := v_curr + INTERVAL '1 day';
  END LOOP;
END;
$$;

COMMENT ON FUNCTION public.calculate_training_end_date(date, int, int) IS 
'Menghitung tanggal selesai pelatihan berdasarkan N hari masuk efektif. Hari Minggu (DOW=0) otomatis diabaikan, dan izin sakit/izin penuh menggeser tanggal selesai.';
