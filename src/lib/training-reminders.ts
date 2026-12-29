import {
  cleanEmployeeId,
  countEffectiveTrainingDays,
  formatDate,
  resolveTrainingOutcome,
} from "@/lib/utils";
import { syncIndonesianHolidays } from "@/lib/indonesian-holidays";

export interface TrainingReminderItem {
  history_id: string;
  agent_id: string;
  batch_id: string;
  employee_id: string;
  full_name: string;
  batch_code: string;
  end_date: string;
  reminder_type: "h_minus_1" | "graduation_day";
}

let syncPromise: Promise<TrainingReminderItem[]> | null = null;

function formatLocalIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/**
 * Computes active training reminders (H-1 remaining effective day and Hari H graduation date)
 * and ensures matching records exist in the notifications table.
 */
export async function syncRemainingOneDayTrainingNotifications(
  supabase: any
): Promise<TrainingReminderItem[]> {
  if (syncPromise) return syncPromise;

  syncPromise = (async () => {
    const reminders: TrainingReminderItem[] = [];
    try {
      await syncIndonesianHolidays();
      const now = new Date();
      const todayStr = formatLocalIsoDate(now);
      const tomorrow = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + 1
      );
      const tomorrowStr = formatLocalIsoDate(tomorrow);

      const [{ data: histories, error: histErr }, { data: existingNotifs }] =
        await Promise.all([
          supabase
            .from("agent_training_history")
            .select(`
              id,
              agent_id,
              batch_id,
              end_date,
              training_status,
              final_result,
              outcome_notes,
              agents (
                id,
                employee_id,
                full_name,
                employment_status
              ),
              training_batches (
                batch_code
              )
            `)
            .not("end_date", "is", null)
            .gte("end_date", todayStr),
          supabase
            .from("notifications")
            .select("type, entity_id")
            .in("type", ["training_ending_soon", "training_graduation_due"])
            .eq("entity_type", "agent_training_history"),
        ]);

      if (histErr || !histories || histories.length === 0) return reminders;

      const notifiedKeys = new Set<string>(
        (existingNotifs || [])
          .filter((n: any) => Boolean(n.entity_id && n.type))
          .map((n: any) => `${n.type}:${n.entity_id}`)
      );

      const toInsert: any[] = [];

      histories.forEach((h: any) => {
        if (!h.id) return;
        if (!h.agents || h.agents.employment_status !== "active") return;

        const outcome = resolveTrainingOutcome(
          h.training_status,
          h.final_result,
          h.outcome_notes
        );
        if (
          outcome.final_result === "passed" ||
          outcome.final_result === "failed" ||
          outcome.final_result === "repeat_batch" ||
          outcome.final_result === "resigned"
        ) {
          return;
        }

        const endDateStr = String(h.end_date).slice(0, 10);
        const agentName = h.agents.full_name || "Agent";
        const empId = cleanEmployeeId(h.agents.employee_id);
        const empLabel = empId !== "-" ? ` (${empId})` : "";
        const batchCode = h.training_batches?.batch_code || "Batch Pelatihan";

        // 1. Pengingat pada Tanggal Kelulusan (Hari H)
        if (endDateStr === todayStr) {
          reminders.push({
            history_id: h.id,
            agent_id: h.agent_id,
            batch_id: h.batch_id,
            employee_id: empId,
            full_name: agentName,
            batch_code: batchCode,
            end_date: endDateStr,
            reminder_type: "graduation_day",
          });

          if (!notifiedKeys.has(`training_graduation_due:${h.id}`)) {
            toInsert.push({
              type: "training_graduation_due",
              title: `Pengingat Tanggal Kelulusan Training: ${agentName}`,
              message: `Hari ini (${formatDate(endDateStr)}) adalah tanggal selesai/kelulusan training untuk agent ${agentName}${empLabel} pada ${batchCode}. Segera lakukan evaluasi akhir.`,
              entity_type: "agent_training_history",
              entity_id: h.id,
              is_read: false,
            });
          }
          return;
        }

        // 2. Pengingat H-1 (sisa 1 hari efektif training)
        if (endDateStr >= tomorrowStr) {
          const remainingEffectiveDays = countEffectiveTrainingDays(
            tomorrowStr,
            endDateStr
          );
          if (remainingEffectiveDays === 1) {
            reminders.push({
              history_id: h.id,
              agent_id: h.agent_id,
              batch_id: h.batch_id,
              employee_id: empId,
              full_name: agentName,
              batch_code: batchCode,
              end_date: endDateStr,
              reminder_type: "h_minus_1",
            });

            if (!notifiedKeys.has(`training_ending_soon:${h.id}`)) {
              toInsert.push({
                type: "training_ending_soon",
                title: `Pengingat H-1 Selesai Training: ${agentName}`,
                message: `Agent ${agentName}${empLabel} pada ${batchCode} memiliki sisa 1 hari training (berakhir ${formatDate(endDateStr)}). Segera siapkan evaluasi kelulusan.`,
                entity_type: "agent_training_history",
                entity_id: h.id,
                is_read: false,
              });
            }
          }
        }
      });

      reminders.sort((a, b) => {
        if (a.reminder_type !== b.reminder_type) {
          return a.reminder_type === "graduation_day" ? -1 : 1;
        }
        return a.end_date.localeCompare(b.end_date);
      });

      if (toInsert.length > 0) {
        await supabase.from("notifications").insert(toInsert);
      }
    } catch (err) {
      console.error("Failed to sync training reminder notifications:", err);
    } finally {
      syncPromise = null;
    }
    return reminders;
  })();

  return syncPromise;
}
