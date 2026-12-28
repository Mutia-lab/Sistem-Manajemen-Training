export const THEME_COLORS = {
  primaryPink: "#EEC0C8",
  white: "#FFFFFF",
  softPinkBg: "#FAF1F3",
  deepRose: "#9B6672",
  darkText: "#25232A",
  mutedText: "#77727A",
  border: "#EEE7E9",
  success: "#238568",
  warning: "#C58A35",
  danger: "#C65D69",
  info: "#557DA8",
} as const;

export const STATUS_COLORS = {
  // Agent Employment
  active: "bg-emerald-50 text-[#238568] border-emerald-200",
  inactive: "bg-gray-50 text-[#77727A] border-gray-200",
  resigned: "bg-rose-50 text-[#C65D69] border-rose-200",

  // Batch Status
  upcoming: "bg-blue-50 text-[#557DA8] border-blue-200",
  ongoing: "bg-pink-50 text-[#9B6672] border-pink-200",
  completed: "bg-emerald-50 text-[#238568] border-emerald-200",
  cancelled: "bg-gray-100 text-[#77727A] border-gray-300",

  // Training Status
  registered: "bg-gray-50 text-[#77727A] border-gray-200",
  in_training: "bg-pink-50 text-[#9B6672] border-pink-200",
  tandem: "bg-sky-50 text-sky-700 border-sky-200",
  evaluation: "bg-amber-50 text-[#C58A35] border-amber-200",
  withdrawn: "bg-rose-50 text-[#C65D69] border-rose-200",

  // Final Result
  pending: "bg-amber-50 text-[#C58A35] border-amber-200",
  passed: "bg-emerald-50 text-[#238568] border-emerald-200",
  failed: "bg-rose-50 text-[#C65D69] border-rose-200",
  repeat_batch: "bg-purple-50 text-purple-700 border-purple-200",
  tandem_recommended: "bg-emerald-50 text-[#238568] border-emerald-200",
  tandem_not_recommended: "bg-amber-50 text-[#C58A35] border-amber-200",

  // Attendance
  present: "bg-emerald-50 text-[#238568] border-emerald-200",
  late: "bg-amber-50 text-[#C58A35] border-amber-200",
  absent: "bg-rose-50 text-[#C65D69] border-rose-200",
  sick: "bg-blue-50 text-[#557DA8] border-blue-200",
  leave: "bg-indigo-50 text-indigo-700 border-indigo-200",
  permission: "bg-teal-50 text-teal-700 border-teal-200",
  off_day: "bg-gray-100 text-[#77727A] border-gray-300",
  holiday: "bg-violet-50 text-violet-700 border-violet-200",
} as const;
