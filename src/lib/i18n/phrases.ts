import type { AppLocale } from "./types";

export interface PhraseEntry {
  zh: string;
  jv: string;
}

export const UI_PHRASES: Record<string, PhraseEntry> = {
  // === Global Navigation, Brand, Header & Sidebar ===
  "AGENT WORKFORCE": { zh: "坐席人力系统", jv: "AGENT WORKFORCE" },
  "TRAINING WORKFORCE": { zh: "培训人力系统", jv: "TRAINING WORKFORCE" },
  "Sistem Manajemen": { zh: "管理系统", jv: "Sistem Manajemen" },
  "Sistem Manajemen Pelatihan & Tenaga Kerja": {
    zh: "坐席培训与人力管理系统",
    jv: "Sistem Manajemen Pelatihan & Tenaga Kerja",
  },
  "Sistem Manajemen Pelatihan & Pemantauan Tenaga Kerja Agent": {
    zh: "坐席培训管理与人力监控系统",
    jv: "Sistem Manajemen Pelatihan & Pemantauan Tenaga Kerja Agent",
  },
  "Aplikasi": { zh: "应用", jv: "Aplikasi" },
  "Dasbor": { zh: "仪表盘", jv: "Dasbor" },
  "Ringkasan Dasbor": { zh: "仪表盘概览", jv: "Ringkesan Dasbor" },
  "Pelatihan": { zh: "培训管理", jv: "Pelatihan" },
  "Master Data Agent": { zh: "坐席主数据", jv: "Master Data Agent" },
  "Batch Pelatihan": { zh: "培训批次", jv: "Batch Pelatihan" },
  "Tenaga Kerja": { zh: "人力管理", jv: "Tenaga Kerja" },
  "Tim & Manpower": { zh: "团队与人力", jv: "Tim & Manpower" },
  "Free Agent": { zh: "自由坐席", jv: "Free Agent" },
  "Penugasan Tandem": { zh: "搭档分配", jv: "Penugasan Tandem" },
  "Perencanaan Alokasi": { zh: "分配规划", jv: "Perencanaan Alokasi" },
  "Presensi Harian": { zh: "每日考勤", jv: "Presensi Saben Dinten" },
  "Laporan & Analisis": { zh: "报告与分析", jv: "Laporan & Analisis" },
  "Laporan Pelatihan": { zh: "培训报告", jv: "Laporan Pelatihan" },
  "Laporan Manpower": { zh: "人力报告", jv: "Laporan Manpower" },
  "Laporan Kebutuhan Manpower": {
    zh: "人力需求报告",
    jv: "Laporan Kebutuhan Manpower",
  },
  "Sistem": { zh: "系统", jv: "Sistem" },
  "Notifikasi": { zh: "通知", jv: "Notifikasi" },
  "Notifikasi Sistem": { zh: "系统通知", jv: "Notifikasi Sistem" },
  "Profil Admin": { zh: "管理员资料", jv: "Profil Admin" },
  "Log Aktivitas": { zh: "操作日志", jv: "Cathetan Aktivitas" },
  "Pengaturan": { zh: "设置", jv: "Pengaturan" },
  "Profil": { zh: "个人资料", jv: "Profil" },
  "Batch": { zh: "批次", jv: "Batch" },
  "Agent": { zh: "坐席", jv: "Agent" },
  "Tim": { zh: "团队", jv: "Tim" },
  "Penugasan": { zh: "分配", jv: "Penugasan" },
  "Alokasi": { zh: "调配", jv: "Alokasi" },
  "Presensi": { zh: "考勤", jv: "Presensi" },
  "Laporan": { zh: "报告", jv: "Laporan" },
  "Manpower": { zh: "人力", jv: "Manpower" },
  "Baru": { zh: "新建", jv: "Enggal" },
  "Sinkron Realtime": { zh: "实时同步", jv: "Sinkron Langsung" },
  "Admin User": { zh: "管理员", jv: "Admin" },
  "Perluas menu": { zh: "展开菜单", jv: "Bikak menu" },
  "Perkecil menu": { zh: "收起菜单", jv: "Ciutake menu" },
  "Keluar": { zh: "退出登录", jv: "Medal" },
  "Bahasa": { zh: "语言", jv: "Basa" },
  "Bahasa Indonesia": { zh: "印度尼西亚语", jv: "Basa Indonesia" },
  "Bahasa Mandarin": { zh: "中文 (普通话)", jv: "Basa Mandarin" },
  "Bahasa China (Mandarin)": { zh: "中文（普通话）", jv: "Basa China (Mandarin)" },
  "Bahasa Jawa": { zh: "爪哇语", jv: "Basa Jawa" },
  "Pilih Bahasa": { zh: "选择语言", jv: "Pilih Basa" },
  "Preferensi Bahasa Aplikasi": {
    zh: "应用语言偏好",
    jv: "Preferensi Basa Aplikasi",
  },
  "Pilih bahasa tampilan aplikasi secara manual.": {
    zh: "手动选择应用界面显示语言。",
    jv: "Pilih basa tampilan aplikasi kanthi manual.",
  },

  // === Auth Pages ===
  "Pelatihan & Tenaga Kerja Agent": {
    zh: "坐席培训与人力管理",
    jv: "Pelatihan & Tenaga Kerja Agent",
  },
  "Portal Administrasi Internal": {
    zh: "内部管理门户",
    jv: "Portal Administrasi Internal",
  },
  "Email Admin": { zh: "管理员邮箱", jv: "Email Admin" },
  "admin@perusahaan.com": { zh: "admin@company.com", jv: "admin@perusahaan.com" },
  "Kata Sandi": { zh: "密码", jv: "Sandi" },
  "Lupa kata sandi?": { zh: "忘记密码？", jv: "Kesupen sandi?" },
  "Memproses...": { zh: "处理中...", jv: "Saweg dipunproses..." },
  "Masuk ke Dasbor": { zh: "登录仪表盘", jv: "Mlebet dhateng Dasbor" },
  "Akses dibatasi hanya untuk Administrator terdaftar.": {
    zh: "仅限已注册的管理员访问。",
    jv: "Akses diwatesi namung kangge Administrator ingkang sampun kadhaftar.",
  },
  "Email atau password yang Anda masukkan salah.": {
    zh: "您输入的邮箱或密码不正确。",
    jv: "Email utawi tembung sandi ingkang panjenengan lebetaken salah.",
  },
  "Terjadi kesalahan jaringan. Silakan coba lagi.": {
    zh: "发生网络错误，请重试。",
    jv: "Ana kesalahan jaringan. Sumangga coba maneh.",
  },
  "Atur Ulang Kata Sandi": { zh: "重置密码", jv: "Atur Ulang Sandi" },
  "Masukkan email admin Anda untuk menerima tautan pemulihan kata sandi.": {
    zh: "请输入您的管理员邮箱以接收密码重置链接。",
    jv: "Lebokake email admin panjenengan kangge nampa tautan pemulihan tembung sandi.",
  },
  "Email Pemulihan Terkirim": {
    zh: "恢复邮件已发送",
    jv: "Email Pemulihan Sampun Dikirim",
  },
  "Silakan periksa kotak masuk email Anda dan ikuti tautan yang diberikan.": {
    zh: "请查收您的邮箱收件箱并点击邮件中的链接。",
    jv: "Sumangga priksa kothak mlebet email panjenengan lan tindakake tautan ingkang dipunparingaken.",
  },
  "Kembali ke halaman masuk": { zh: "返回登录页面", jv: "Wangsul dhateng kaca mlebet" },
  "Mengirim...": { zh: "发送中...", jv: "Saweg ngintun..." },
  "Kirim Tautan Pemulihan": {
    zh: "发送恢复链接",
    jv: "Kirim Tautan Pemulihan",
  },

  // === Common Actions & Status Labels ===
  "Batal": { zh: "取消", jv: "Batal" },
  "Simpan": { zh: "保存", jv: "Simpen" },
  "Menyimpan...": { zh: "保存中...", jv: "Saweg nyimpen..." },
  "Simpan Perubahan": { zh: "保存更改", jv: "Simpen Owah-owahan" },
  "Edit": { zh: "编辑", jv: "Sunting" },
  "Hapus": { zh: "删除", jv: "Busak" },
  "Menghapus...": { zh: "删除中...", jv: "Saweg mbusak..." },
  "Detail": { zh: "详情", jv: "Rincian" },
  "Aksi": { zh: "操作", jv: "Aksi" },
  "Status": { zh: "状态", jv: "Status" },
  "Catatan": { zh: "备注", jv: "Cathetan" },
  "Catatan (Opsional)": { zh: "备注（可选）", jv: "Cathetan (Opsional)" },
  "Catatan Tambahan": { zh: "附加备注", jv: "Cathetan Tambahan" },
  "Kontak": { zh: "联系方式", jv: "Kontak" },
  "Segarkan": { zh: "刷新", jv: "Segarke" },
  "Ekspor Excel (.xlsx)": { zh: "导出 Excel (.xlsx)", jv: "Ekspor Excel (.xlsx)" },
  "Pilih Beberapa": { zh: "批量选择", jv: "Pilih Sawetawis" },
  "Batal Pilih": { zh: "取消选择", jv: "Batal Pilih" },
  "Kosongkan Pilihan": { zh: "清空选择", jv: "Kosongake Pilihan" },
  "Kosongkan": { zh: "清空", jv: "Kosongake" },
  "Pilih Semua": { zh: "全选", jv: "Pilih Sedaya" },
  "Tanggal": { zh: "日期", jv: "Tanggal" },
  "Tanggal:": { zh: "日期：", jv: "Tanggal:" },
  "Tanggal Mulai": { zh: "开始日期", jv: "Tanggal Wiwit" },
  "Tanggal Selesai": { zh: "结束日期", jv: "Tanggal Pungkasan" },
  "Tanggal Berakhir": { zh: "结束日期", jv: "Tanggal Rampung" },
  "Sekarang": { zh: "至今", jv: "Samenika" },
  "hari": { zh: "天", jv: "dinten" },
  "Hari": { zh: "天", jv: "Dinten" },
  "Dari": { zh: "共", jv: "Saking" },
  "dari": { zh: "共", jv: "saking" },
  "ke": { zh: "至", jv: "dhateng" },
  "s/d": { zh: "至", jv: "nganti" },
  "Selesai": { zh: "已完成", jv: "Rampung" },
  "Aktif": { zh: "在职/活跃", jv: "Aktif" },
  "Tidak Aktif": { zh: "非活跃", jv: "Mboten Aktif" },
  "Mengundurkan Diri": { zh: "已离职", jv: "Mundur" },
  "Tandem": { zh: "搭档实训", jv: "Tandem" },
  "Tandem (Direkomendasikan)": { zh: "搭档（推荐）", jv: "Tandem (Direkomendasikake)" },
  "Tandem (Belum Direkomendasikan)": {
    zh: "搭档（暂不推荐）",
    jv: "Tandem (Dereng Direkomendasikake)",
  },
  "Lulus Training": { zh: "培训合格", jv: "Lulus Pelatihan" },
  "Tidak Lulus": { zh: "未合格", jv: "Mboten Lulus" },
  "Mengulang Batch": { zh: "重修批次", jv: "Baleni Batch" },
  "Menunggu Evaluasi": { zh: "待评估", jv: "Ngenteni Evaluasi" },
  "Menunggu Penilaian": { zh: "等待评分", jv: "Ngenteni Penilaian" },
  "Terdaftar": { zh: "已报名", jv: "Sampun Kadhaftar" },
  "Dalam Pelatihan": { zh: "培训中", jv: "Saweg Pelatihan" },
  "Evaluasi": { zh: "评估中", jv: "Evaluasi" },
  "Akan Datang": { zh: "即将开始", jv: "Badhe Teka" },
  "Sedang Berjalan": { zh: "进行中", jv: "Saweg Lumampah" },
  "Dibatalkan": { zh: "已取消", jv: "Dibatalake" },
  "Berakhir": { zh: "已结束", jv: "Rampung" },
  "Mutasi Tim": { zh: "团队调动", jv: "Mutasi Tim" },
  "Penugasan Ulang": { zh: "重新分配", jv: "Penugasan Maneh" },
  "Backup Bayangan": { zh: "影子替补", jv: "Backup Bayangan" },
  "Hadir": { zh: "出勤", jv: "Rawuh" },
  "Terlambat": { zh: "迟到", jv: "Kasep" },
  "Alpha": { zh: "缺勤", jv: "Alpha" },
  "Sakit": { zh: "病假", jv: "Sakit" },
  "Cuti": { zh: "年假/休假", jv: "Cuti" },
  "Izin": { zh: "事假", jv: "Izin" },
  "Libur Rutin": { zh: "常规休息", jv: "Libur Rutin" },
  "Libur Nasional": { zh: "法定节假日", jv: "Libur Nasional" },

  // === Dashboard ===
  "Dasbor Operasional": { zh: "运营仪表盘", jv: "Dasbor Operasional" },
  "Pemantauan real-time intake agent, siklus pelatihan, dan kebutuhan manpower tim.": {
    zh: "实时监控坐席入职、培训周期及团队人力需求。",
    jv: "Pemantauan langsung intake agent, siklus pelatihan, lan kebutuhan manpower tim.",
  },
  "Rencanakan Alokasi": { zh: "规划分配", jv: "Rencanakake Alokasi" },
  "Pemenuhan Manpower Tim": { zh: "团队人力配置达成情况", jv: "Kecukupan Manpower Tim" },
  "Perbandingan Target HC vs Realisasi HC per tim operasional aktif": {
    zh: "活跃运营团队目标人力与实际人力对比",
    jv: "Perbandingan Target HC vs Realisasi HC saben tim operasional aktif",
  },
  "Lihat detail →": { zh: "查看详情 →", jv: "Pirsani rincian →" },
  "Belum ada data tim operasional.": {
    zh: "暂无运营团队数据。",
    jv: "Dereng wonten data tim operasional.",
  },
  "Distribusi Pipeline Pelatihan": {
    zh: "培训流程分布",
    jv: "Distribusi Alur Pelatihan",
  },
  "Status terkini agent dalam batch pelatihan": {
    zh: "培训批次中坐席的当前状态",
    jv: "Status paling enggal agent ing batch pelatihan",
  },
  "Peringatan Operasional": { zh: "运营提醒", jv: "Pepeling Operasional" },
  "Tidak ada notifikasi baru saat ini.": {
    zh: "当前暂无新通知。",
    jv: "Samenika dereng ana notifikasi enggal.",
  },
  "Aksi Cepat Admin": { zh: "管理员快捷操作", jv: "Aksi Cepet Admin" },
  "Buat Batch Pelatihan Baru": { zh: "新建培训批次", jv: "Damel Batch Pelatihan Enggal" },
  "Impor Agent dari Excel": { zh: "从 Excel 导入坐席", jv: "Impor Agent saking Excel" },
  "Input Presensi Hari Ini": { zh: "录入今日考勤", jv: "Isi Presensi Dinten Punika" },
  "Target HC": { zh: "目标人力", jv: "Target HC" },
  "Realisasi HC": { zh: "实际人力", jv: "Realisasi HC" },
  "Kekurangan (Minus HC)": { zh: "缺口人力", jv: "Kurange (Minus HC)" },
  "Agent Dalam Pelatihan": { zh: "培训中坐席", jv: "Agent Saweg Pelatihan" },
  "Siap Masuk Tandem": { zh: "待安排搭档", jv: "Siap Mlebet Tandem" },
  "Total Kekurangan HC Tim": { zh: "团队人力总缺口", jv: "Total Kurange HC Tim" },
  "Tingkat Kehadiran Hari Ini": { zh: "今日出勤率", jv: "Tingkat Kehadiran Dinten Punika" },
  "Batch Aktif": { zh: "进行中批次", jv: "Batch Aktif" },
  "Lulus / Siap Alokasi": { zh: "合格 / 待分配", jv: "Lulus / Siap Alokasi" },

  // === Notifications & Activity Logs & Profile ===
  "Peringatan operasional, masa pelatihan berakhir, dan status pemenuhan manpower.": {
    zh: "运营预警、培训结业提醒及人力配置达成状态。",
    jv: "Pepeling operasional, wektu pelatihan rampung, lan status kecukupan manpower.",
  },
  "Tandai Semua Sudah Dibaca": { zh: "全部标为已读", jv: "Tandhani Sedaya Sampun Diwaca" },
  "Memuat notifikasi...": { zh: "正在加载通知...", jv: "Saweg ngemot notifikasi..." },
  "Tidak Ada Notifikasi Tertunda": {
    zh: "暂无待处理通知",
    jv: "Mboten Wonten Notifikasi Ingkang Tertunda",
  },
  "Semua operasional berjalan lancar dan tidak ada tindakan yang diperlukan.": {
    zh: "所有运营均运行顺畅，无需额外操作。",
    jv: "Sedaya operasional mlaku lancar lan mboten wonten tindakan ingkang dipunbetahaken.",
  },
  "Tandai sudah dibaca": { zh: "标为已读", jv: "Tandhani sampun dipunwaos" },
  "Jejak Audit & Log Aktivitas": {
    zh: "审计追踪与操作日志",
    jv: "Jejak Audit & Cathetan Aktivitas",
  },
  "Catatan riwayat perubahan data, aksi mutasi, penugasan tim, dan evaluasi hasil pelatihan.": {
    zh: "记录数据变更、调动操作、团队分配及培训评估历史。",
    jv: "Cathetan riwayat owah-owahan data, aksi mutasi, penugasan tim, lan evaluasi asil pelatihan.",
  },
  "Cari aksi (cth: TRANSFER_AGENT, CONFIRM_ALLOCATION) atau entitas...": {
    zh: "搜索操作（如 TRANSFER_AGENT、CONFIRM_ALLOCATION）或实体...",
    jv: "Pados aksi (tuladhanipun: TRANSFER_AGENT, CONFIRM_ALLOCATION) utawi entitas...",
  },
  "Waktu": { zh: "时间", jv: "Wektu" },
  "Pelaku (Admin)": { zh: "操作人（管理员）", jv: "Pelaku (Admin)" },
  "Entitas Terkait": { zh: "关联对象", jv: "Entitas Gegandhengan" },
  "Detail Perubahan": { zh: "变更详情", jv: "Rincian Owah-owahan" },
  "Memuat log aktivitas...": { zh: "正在加载操作日志...", jv: "Saweg ngemot cathetan aktivitas..." },
  "Belum ada catatan aktivitas tercatat.": {
    zh: "暂无操作日志记录。",
    jv: "Dereng wonten cathetan aktivitas ingkang kacathet.",
  },
  "Profil & Keamanan Administrator": {
    zh: "管理员资料与安全设置",
    jv: "Profil & Keamanan Administrator",
  },
  "Kelola informasi identitas administrator dan pembaruan kata sandi.": {
    zh: "管理管理员身份信息、系统语言及密码修改。",
    jv: "Kelola informasi identitas administrator, basa aplikasi, lan nganyari tembung sandi.",
  },
  "Informasi Akun Administrator": {
    zh: "管理员账户信息",
    jv: "Informasi Akun Administrator",
  },
  "Profil berhasil diperbarui.": {
    zh: "个人资料更新成功。",
    jv: "Profil kasil dipunanyari.",
  },
  "Email Administrator": { zh: "管理员邮箱", jv: "Email Administrator" },
  "Nama Lengkap": { zh: "全名", jv: "Nami Lengkap" },
  "Nomor Telepon": { zh: "电话号码", jv: "Nomer Telepon" },
  "Simpan Profil": { zh: "保存资料", jv: "Simpen Profil" },
  "Ganti Kata Sandi": { zh: "修改密码", jv: "Ganti Sandi" },
  "Kata sandi berhasil diubah!": {
    zh: "密码修改成功！",
    jv: "Tembung sandi kasil dipungantos!",
  },
  "Kata Sandi Baru": { zh: "新密码", jv: "Sandi Enggal" },
  "Minimal 6 karakter": { zh: "至少6个字符", jv: "Minimal 6 karakter" },
  "Ulangi Kata Sandi Baru": { zh: "确认新密码", jv: "Baleni Sandi Enggal" },
  "Mengubah...": { zh: "修改中...", jv: "Saweg nggantos..." },
  "Perbarui Kata Sandi": { zh: "更新密码", jv: "Enggalaken Sandi" },

  // === Reports Manpower ===
  "Analisis kebutuhan agent tandem disinkronkan dari": {
    zh: "搭档坐席需求分析已同步自",
    jv: "Analisis kebutuhan agent tandem dipunsinkronaken saking",
  },
  ", diurutkan dari tim yang paling membutuhkan karyawan hingga yang sudah optimal.": {
    zh: "，按最缺人团队到已满编团队排序。",
    jv: ", dipunurutaken saking tim ingkang paling mbetahaken karyawan nganti ingkang sampun optimal.",
  },
  "Total Team Leader": { zh: "团队长总数", jv: "Total Team Leader" },
  "tim / aplikasi aktif": { zh: "个活跃团队/应用", jv: "tim / aplikasi aktif" },
  "Total Ditetapkan (Target)": { zh: "总定编（目标）", jv: "Total Ditetapake (Target)" },
  "Pemenuhan:": { zh: "达成率：", jv: "Kecukupan:" },
  "Total Realisasi Saat Ini": { zh: "当前实际总人力", jv: "Total Realisasi Samenika" },
  "Kandidat siap tandem:": { zh: "待安排搭档人数：", jv: "Kandidat siap tandem:" },
  "Kebutuhan Agent Tandem": { zh: "搭档坐席需求", jv: "Kebutuhan Agent Tandem" },
  "Kebutuhan Agent": { zh: "坐席需求", jv: "Kebutuhan Agent" },
  "Total kekurangan personil": { zh: "总缺口人数", jv: "Total kurange personil" },
  "Cari nama Team Leader, aplikasi/tim, atau kode tim...": {
    zh: "搜索团队长姓名、应用/团队或团队代码...",
    jv: "Pados nami Team Leader, aplikasi/tim, utawi kode tim...",
  },
  "Urut Kekurangan (Semua Tim)": {
    zh: "按缺口排序（所有团队）",
    jv: "Urut Kekurangan (Sedaya Tim)",
  },
  "Grup per Team Leader": { zh: "按团队长分组", jv: "Klompok saben Team Leader" },
  "Aplikasi / Tim yang Dihandle": {
    zh: "负责的应用/团队",
    jv: "Aplikasi / Tim ingkang Ditangani",
  },
  "Team Leader": { zh: "团队长", jv: "Team Leader" },
  "Jumlah Ditetapkan (Target)": { zh: "定编人数（目标）", jv: "Jumlah Ditetapake (Target)" },
  "Jumlah Realisasi Saat Ini": { zh: "当前实际人数", jv: "Jumlah Realisasi Samenika" },
  "Kebutuhan Tandem (Kekurangan HC)": {
    zh: "搭档需求（缺口人力）",
    jv: "Kebutuhan Tandem (Kurange HC)",
  },
  "Kelebihan (Over HC)": { zh: "超编人数", jv: "Luwihane (Over HC)" },
  "Pemenuhan": { zh: "达成率", jv: "Kecukupan" },
  "Menghitung status kebutuhan manpower...": {
    zh: "正在计算人力需求状态...",
    jv: "Saweg ngetang status kebutuhan manpower...",
  },
  "Belum ada data tim aktif.": { zh: "暂无活跃团队数据。", jv: "Dereng wonten data tim aktif." },
  "Kode:": { zh: "代码：", jv: "Kode:" },
  "Mbetahaken": { zh: "需补充", jv: "Mbetahaken" },
  "Perlu Tandem": { zh: "需搭档", jv: "Perlu Tandem" },
  "Optimal": { zh: "满编/最优", jv: "Optimal" },
  "Memuat laporan kebutuhan manpower per Team Leader...": {
    zh: "正在加载各团队长人力需求报告...",
    jv: "Saweg ngemot laporan kebutuhan manpower saben Team Leader...",
  },
  "Tim / Aplikasi": { zh: "团队 / 应用", jv: "Tim / Aplikasi" },
  "Target:": { zh: "目标：", jv: "Target:" },
  "Realisasi:": { zh: "实际：", jv: "Realisasi:" },
  "Kurang": { zh: "缺", jv: "Kurang" },
  "HC": { zh: "人", jv: "HC" },
  "Kebutuhan Tandem": { zh: "搭档需求", jv: "Kebutuhan Tandem" },

  // === Reports Training ===
  "Laporan & Analisis Pelatihan": {
    zh: "培训报告与分析",
    jv: "Laporan & Analisis Pelatihan",
  },
  "Penilaian pelatihan mencakup": { zh: "培训评估包含", jv: "Penilaian pelatihan nyakup" },
  "Attitude": { zh: "工作态度", jv: "Attitude" },
  "(5 aspek),": { zh: "（5项），", jv: "(5 aspek)," },
  "Absensi": { zh: "考勤表现", jv: "Absensi" },
  "(sumber Presensi Harian), dan": {
    zh: "（来源于每日考勤），以及",
    jv: "(sumber Presensi Saben Dinten), lan",
  },
  "Performa": { zh: "业务绩效", jv: "Performa" },
  "(7 aspek).": { zh: "（7项）。", jv: "(7 aspek)." },
  "Total Peserta": { zh: "学员总数", jv: "Total Peserta" },
  "Rata-rata Attitude": { zh: "平均态度分", jv: "Rata-rata Attitude" },
  "5 aspek perilaku": { zh: "5项行为维度", jv: "5 aspek perilaku" },
  "Rata-rata Absensi": { zh: "平均出勤分", jv: "Rata-rata Absensi" },
  "Dari Presensi Harian": { zh: "来自每日考勤", jv: "Saking Presensi Saben Dinten" },
  "Rata-rata Performa": { zh: "平均绩效分", jv: "Rata-rata Performa" },
  "7 aspek kompetensi": { zh: "7项能力维度", jv: "7 aspek kompetensi" },
  "Ringkasan Per Batch Pelatihan": {
    zh: "各培训批次汇总",
    jv: "Ringkesan Saben Batch Pelatihan",
  },
  "Tampilkan Semua Batch": { zh: "显示全部批次", jv: "Tampilake Sedaya Batch" },
  "Periode & Durasi": { zh: "周期与天数", jv: "Periode & Durasi" },
  "Peserta": { zh: "学员数", jv: "Peserta" },
  "Lulus": { zh: "合格", jv: "Lulus" },
  "Kelulusan": { zh: "合格率", jv: "Kelulusan" },
  "Menghitung laporan pelatihan...": {
    zh: "正在统计培训报告...",
    jv: "Saweg ngetang laporan pelatihan...",
  },
  "Belum ada data batch pelatihan.": {
    zh: "暂无培训批次数据。",
    jv: "Dereng wonten data batch pelatihan.",
  },
  "hari masuk (Minggu libur)": {
    zh: "个培训日（周日休息）",
    jv: "dinten mlebet (Minggu libur)",
  },
  "Cari nama agent, Employee ID, atau nama batch...": {
    zh: "搜索坐席姓名、工号或批次名称...",
    jv: "Pados nami agent, Employee ID, utawi nami batch...",
  },
  "Semua Batch Pelatihan": { zh: "所有培训批次", jv: "Sedaya Batch Pelatihan" },
  "Penilaian Peserta Pelatihan (Attitude, Absensi & Performa)": {
    zh: "培训学员评估（态度、考勤与绩效）",
    jv: "Penilaian Peserta Pelatihan (Attitude, Absensi & Performa)",
  },
  "Nilai Absensi ditarik otomatis dari": {
    zh: "考勤分数自动同步自",
    jv: "Nilai Absensi dipunpundhut otomatis saking",
  },
  "selama periode pelatihan.": {
    zh: "（培训周期内）。",
    jv: "sajrone periode pelatihan.",
  },
  "Buka Presensi Harian →": { zh: "打开每日考勤 →", jv: "Bikak Presensi Saben Dinten →" },
  "Agent & Batch": { zh: "坐席与批次", jv: "Agent & Batch" },
  "Attitude (5 Aspek)": { zh: "态度（5项）", jv: "Attitude (5 Aspek)" },
  "Absensi (Presensi)": { zh: "考勤（出勤）", jv: "Absensi (Presensi)" },
  "Performa (7 Aspek)": { zh: "绩效（7项）", jv: "Performa (7 Aspek)" },
  "Post Test": { zh: "结业测试", jv: "Post Test" },
  "Rata-rata Akhir": { zh: "综合均分", jv: "Rata-rata Pungkasan" },
  "Memuat data penilaian peserta...": {
    zh: "正在加载学员评估数据...",
    jv: "Saweg ngemot data penilaian peserta...",
  },
  "Belum ada peserta pelatihan yang sesuai filter.": {
    zh: "暂无符合筛选条件的培训学员。",
    jv: "Dereng wonten peserta pelatihan ingkang cocog karo filter.",
  },
  "aspek": { zh: "项", jv: "aspek" },
  "hr masuk": { zh: "天出勤", jv: "dinten mlebet" },
  "Belum ada presensi": { zh: "暂无考勤", jv: "Dereng wonten presensi" },
  "Input Nilai": { zh: "录入评分", jv: "Isi Nilai" },
  "Lihat rincian aspek": { zh: "查看维度详情", jv: "Pirsani rincian aspek" },
  "1. Attitude": { zh: "1. 工作态度", jv: "1. Attitude" },
  "Rata-rata:": { zh: "平均：", jv: "Rata-rata:" },
  "2. Absensi (Presensi Harian)": { zh: "2. 考勤（每日考勤）", jv: "2. Absensi (Presensi Saben Dinten)" },
  "Sakit / Izin / Cuti": { zh: "病假 / 事假 / 休假", jv: "Sakit / Izin / Cuti" },
  "Alpha / Mangkir": { zh: "缺勤 / 旷工", jv: "Alpha / Mangkir" },
  "3. Performa": { zh: "3. 业务绩效", jv: "3. Performa" },
  "Penilaian Attitude & Performa Peserta": {
    zh: "学员态度与绩效评估",
    jv: "Penilaian Attitude & Performa Peserta",
  },
  "Absensi (Otomatis dari Presensi Harian)": {
    zh: "考勤（自动读取自每日考勤）",
    jv: "Absensi (Otomatis saking Presensi Saben Dinten)",
  },
  "Periode": { zh: "周期", jv: "Periode" },
  "• Hadir:": { zh: "• 出勤：", jv: "• Rawuh:" },
  ", Terlambat:": { zh: "，迟到：", jv: ", Kasep:" },
  ", Sakit/Izin/Cuti:": { zh: "，病/事/休假：", jv: ", Sakit/Izin/Cuti:" },
  ", Alpha:": { zh: "，缺勤：", jv: ", Alpha:" },
  "1. Penilaian Attitude (Skala 0 - 100)": {
    zh: "1. 态度评分（0 - 100分）",
    jv: "1. Penilaian Attitude (Skala 0 - 100)",
  },
  "2. Penilaian Performa (Skala 0 - 100)": {
    zh: "2. 绩效评分（0 - 100分）",
    jv: "2. Penilaian Performa (Skala 0 - 100)",
  },
  "Rata-rata Gabungan (Attitude, Absensi, Performa):": {
    zh: "综合平均分（态度、考勤、绩效）：",
    jv: "Rata-rata Gabungan (Attitude, Absensi, Performa):",
  },
  "Simpan Penilaian": { zh: "保存评估", jv: "Simpen Penilaian" },

  // === Master Data Agent & Agent Detail ===
  "Data induk seluruh agent, status pelatihan, dan penugasan tim.": {
    zh: "所有坐席的主数据、培训状态与团队分配记录。",
    jv: "Data induk sedaya agent, status pelatihan, lan penugasan tim.",
  },
  "Impor Excel Massal": { zh: "Excel 批量导入", jv: "Impor Excel Massal" },
  "Tambah Agent Baru": { zh: "新增坐席", jv: "Tambah Agent Enggal" },
  "Cari Employee ID, nama agent, atau tim...": {
    zh: "搜索工号、坐席姓名或团队...",
    jv: "Pados Employee ID, nami agent, utawi tim...",
  },
  "Semua Status Kepegawaian": { zh: "全部在职状态", jv: "Sedaya Status Kepegawaian" },
  "Pilih semua agent yang tampil": { zh: "全选当前显示坐席", jv: "Pilih sedaya agent ingkang katon" },
  "Employee ID & Nama": { zh: "工号与姓名", jv: "Employee ID & Nami" },
  "Status Kepegawaian": { zh: "在职状态", jv: "Status Kepegawaian" },
  "Status Pelatihan": { zh: "培训状态", jv: "Status Pelatihan" },
  "Hasil Pelatihan": { zh: "培训结果", jv: "Asil Pelatihan" },
  "Tim Operasional": { zh: "运营团队", jv: "Tim Operasional" },
  "Memuat data agent...": { zh: "正在加载坐席数据...", jv: "Saweg ngemot data agent..." },
  "Tidak ada data agent yang sesuai.": {
    zh: "未找到匹配的坐席数据。",
    jv: "Mboten wonten data agent ingkang cocog.",
  },
  "Belum ditandemkan": { zh: "尚未分配搭档", jv: "Dereng ditandemke" },
  "Lihat Detail & Lifecycle Agent": {
    zh: "查看坐席详情与周期记录",
    jv: "Pirsani Rincian & Lifecycle Agent",
  },
  "Edit Manual Data Agent": { zh: "手动编辑坐席资料", jv: "Sunting Manual Data Agent" },
  "Hapus Agent": { zh: "删除坐席", jv: "Busak Agent" },
  "Tambah Master Agent": { zh: "添加主数据坐席", jv: "Tambah Master Agent" },
  "Tambahkan data induk agent baru ke dalam sistem.": {
    zh: "向系统添加新的坐席主数据。",
    jv: "Tambahake data induk agent enggal dhateng sistem.",
  },
  "Employee ID": { zh: "员工工号", jv: "Employee ID" },
  "(Otomatis diisi \"-\" jika kosong)": {
    zh: "（留空将自动填为 \"-\"）",
    jv: "(Otomatis diisi \"-\" menawi kosong)",
  },
  "Nama lengkap agent": { zh: "坐席全名", jv: "Nami lengkap agent" },
  "No. Telepon / WA": { zh: "电话 / 微信 / WA", jv: "No. Telepon / WA" },
  "Email": { zh: "电子邮箱", jv: "Email" },
  "Tim Penempatan (Opsional)": { zh: "分配团队（可选）", jv: "Tim Penempatan (Opsional)" },
  "-- Belum Ditugaskan ke Tim --": {
    zh: "-- 暂未分配团队 --",
    jv: "-- Dereng Ditugasake dhateng Tim --",
  },
  "Kode tim dapat digunakan bersama oleh banyak agent.": {
    zh: "团队代码可由多名坐席共用。",
    jv: "Kode tim bisa dipunginakaken sesarengan dening kathah agent.",
  },
  "Catatan keahlian, background...": {
    zh: "技能、背景等备注...",
    jv: "Cathetan keahlian, latar mburi...",
  },
  "Simpan Agent": { zh: "保存坐席", jv: "Simpen Agent" },
  "Edit Data Agent": { zh: "编辑坐席资料", jv: "Sunting Data Agent" },
  "Status Employment": { zh: "雇佣状态", jv: "Status Kepegawaian" },
  "Active": { zh: "在职 (Active)", jv: "Aktif (Active)" },
  "Inactive": { zh: "停用 (Inactive)", jv: "Mboten Aktif (Inactive)" },
  "Resigned": { zh: "离职 (Resigned)", jv: "Mundur (Resigned)" },
  "Nama Lengkap Agent": { zh: "坐席全名", jv: "Nami Lengkap Agent" },
  "Tim Penempatan": { zh: "所属团队", jv: "Tim Penempatan" },
  "-- Tidak Ada / Lepas Tim --": {
    zh: "-- 无团队 / 移出团队 --",
    jv: "-- Mboten Wonten / Copot Tim --",
  },
  "Nama Agent:": { zh: "坐席姓名：", jv: "Nami Agent:" },
  "Employee ID:": { zh: "员工工号：", jv: "Employee ID:" },
  "Status:": { zh: "状态：", jv: "Status:" },
  "Peringatan Penghapusan Data": { zh: "数据删除警告", jv: "Pepeling Mbusek Data" },
  "Hapus Data Agent": { zh: "删除坐席资料", jv: "Busak Data Agent" },
  "Apakah Anda yakin ingin menghapus data agent ini?": {
    zh: "您确定要删除该坐席的资料吗？",
    jv: "Apa panjenengan yakin arep mbusak data agent punika?",
  },
  "Inggih, Hapus Agent": { zh: "确认删除坐席", jv: "Inggih, Busak Agent" },
  "Tidak ada catatan khusus untuk agent ini.": {
    zh: "该坐席暂无特别备注。",
    jv: "Mboten wonten cathetan khusus kangge agent punika.",
  },
  "Impor Massal Agent dari Excel": {
    zh: "从 Excel 批量导入坐席",
    jv: "Impor Massal Agent saking Excel",
  },
  "Impor banyak agent sekaligus dari file Excel (.xlsx) langsung ke batch pelatihan.": {
    zh: "通过 Excel (.xlsx) 文件一次性将多名坐席导入到培训批次。",
    jv: "Impor kathah agent sekaligus saking file Excel (.xlsx) langsung dhateng batch pelatihan.",
  },
  "Impor Berhasil Diproses!": { zh: "导入处理完成！", jv: "Impor Kasil Diproses!" },
  "Ringkasan proses impor agent:": { zh: "坐席导入处理摘要：", jv: "Ringkesan proses impor agent:" },
  "Total Baris": { zh: "总行数", jv: "Total Baris" },
  "Berhasil": { zh: "成功", jv: "Kasil" },
  "Gagal / Dilewati": { zh: "失败 / 跳过", jv: "Gagal / Dilewati" },
  "Pilih Target Batch Pelatihan": { zh: "选择目标培训批次", jv: "Pilih Target Batch Pelatihan" },
  "Template Excel": { zh: "Excel 模板", jv: "Template Excel" },
  "Unduh Template Excel": { zh: "下载 Excel 模板", jv: "Undhuh Template Excel" },
  "Unggah File (.xlsx)": { zh: "上传文件 (.xlsx)", jv: "Unggah File (.xlsx)" },
  "Valid:": { zh: "有效：", jv: "Valid:" },
  "Invalid:": { zh: "无效：", jv: "Mboten Valid:" },
  "Baris": { zh: "行", jv: "Baris" },
  "Nama": { zh: "姓名", jv: "Nami" },
  "Tgl Mulai": { zh: "开始日期", jv: "Tgl Wiwit" },
  "Status Validasi": { zh: "校验状态", jv: "Status Validasi" },
  "Siap Import": { zh: "待导入", jv: "Siap Impor" },
  "Mengimpor...": { zh: "导入中...", jv: "Saweg ngimpor..." },
  "Memuat detail lifecycle agent...": {
    zh: "正在加载坐席周期详情...",
    jv: "Saweg ngemot rincian lifecycle agent...",
  },
  "Data agent tidak ditemukan.": { zh: "未找到坐席数据。", jv: "Data agent ora kapanggih." },
  "Kembali ke daftar agent": { zh: "返回坐席列表", jv: "Wangsul dhateng daftar agent" },
  "Informasi Kontak": { zh: "联系信息", jv: "Informasi Kontak" },
  "Telepon / WA:": { zh: "电话 / WA：", jv: "Telepon / WA:" },
  "Email:": { zh: "邮箱：", jv: "Email:" },
  "Terdaftar:": { zh: "注册时间：", jv: "Kadhaftar:" },
  "Penugasan Tim Saat Ini": { zh: "当前团队分配", jv: "Penugasan Tim Samenika" },
  "Tipe:": { zh: "类型：", jv: "Tipe:" },
  "• Mulai:": { zh: "• 开始：", jv: "• Wiwit:" },
  "Belum ada penugasan tim aktif.": {
    zh: "暂无活跃的团队分配。",
    jv: "Dereng wonten penugasan tim aktif.",
  },
  "Riwayat Pelatihan": { zh: "培训历史", jv: "Riwayat Pelatihan" },
  "Hasil Akhir": { zh: "最终结果", jv: "Asil Pungkasan" },
  "Skor": { zh: "分数", jv: "Skor" },
  "Evaluasi / Catatan": { zh: "评估 / 备注", jv: "Evaluasi / Cathetan" },
  "Belum ada riwayat pelatihan.": { zh: "暂无培训历史。", jv: "Dereng wonten riwayat pelatihan." },
  "Tgl:": { zh: "日期：", jv: "Tgl:" },
  "Riwayat Penugasan Tim": { zh: "团队分配历史", jv: "Riwayat Penugasan Tim" },
  "Tipe Penugasan": { zh: "分配类型", jv: "Tipe Penugasan" },
  "Belum ada riwayat penugasan tim.": {
    zh: "暂无团队分配历史。",
    jv: "Dereng wonten riwayat penugasan tim.",
  },
  "Perbarui data master dan status": {
    zh: "更新主数据及状态",
    jv: "Enggalaken data master lan status",
  },
  "Resigned (Mengundurkan Diri)": { zh: "已离职 (Resigned)", jv: "Mundur (Resigned)" },
  "Peringatan: Mengubah status menjadi Resigned akan secara otomatis mengakhiri penugasan tim yang sedang aktif.": {
    zh: "注意：将状态改为离职将自动结束当前活跃的团队分配。",
    jv: "Pepeling: Ngganti status dados Resigned badhe otomatis mungkasi penugasan tim ingkang saweg aktif.",
  },
  "Apakah Anda yakin ingin menghapus agent ini secara permanen?": {
    zh: "您确定要永久删除该坐席吗？",
    jv: "Apa panjenengan yakin arep mbusak agent punika salajengipun?",
  },
  "Peringatan Penghapusan Permanen": {
    zh: "永久删除警告",
    jv: "Pepeling Pambusakan Permanen",
  },
  "Menghapus agent ini akan menghapus seluruh data terkait (riwayat pelatihan, absensi harian, dan alokasi tim tandem) dari sistem secara permanen. Tindakan ini tidak dapat dibatalkan.": {
    zh: "删除该坐席将从系统中永久删除其所有关联数据（培训记录、每日考勤及团队搭档分配），此操作不可撤销。",
    jv: "Mbusek agent punika badhe mbusak sedaya data ingkang gegandhengan (riwayat pelatihan, absensi saben dinten, lan alokasi tim tandem) saking sistem kanthi permanen. Tindakan punika mboten saged dipunbatalaken.",
  },

  // === Training Batches ===
  "Kembali ke daftar batch": { zh: "返回批次列表", jv: "Wangsul dhateng daftar batch" },
  "Tentukan kode batch, nama, tanggal mulai, dan durasi (maksimal 14 hari).": {
    zh: "设定批次代码、名称、开始日期及周期天数（最多14天）。",
    jv: "Temtokake kode batch, nami, tanggal wiwit, lan durasi (maksimal 14 dinten).",
  },
  "Kode Batch": { zh: "批次代码", jv: "Kode Batch" },
  "Nama Batch": { zh: "批次名称", jv: "Nami Batch" },
  "Durasi Pelatihan (Hari Masuk)": { zh: "培训时长（有效出勤日）", jv: "Durasi Pelatihan (Dinten Mlebet)" },
  "14 hari masuk (Hari Minggu libur)": {
    zh: "14个培训日（周日休息）",
    jv: "14 dinten mlebet (Minggu libur)",
  },
  "Estimasi Selesai (14 Hari Masuk)": {
    zh: "预计结业日期（14个有效日）",
    jv: "Perkiraan Rampung (14 Dinten Mlebet)",
  },
  "Ketentuan Perhitungan Periode Pelatihan (14 Hari Masuk):": {
    zh: "培训周期计算规则（14个有效培训日）：",
    jv: "Ketentuan Petungan Periode Pelatihan (14 Dinten Mlebet):",
  },
  "Masa pelatihan dihitung berdasarkan": {
    zh: "培训周期按",
    jv: "Wektu pelatihan dipunetang adhedhasar",
  },
  "14 hari masuk/efektif": { zh: "14个有效出勤日", jv: "14 dinten mlebet/efektif" },
  "Minggu libur dan tidak dihitung": {
    zh: "周日休息不计入",
    jv: "Minggu libur lan mboten dipunetang",
  },
  ". Apabila di kemudian hari agent memiliki": {
    zh: "。如后续坐席有",
    jv: ". Yen ing tembe mburi agent gadhah",
  },
  "izin sakit": { zh: "病假", jv: "izin sakit" },
  "atau": { zh: "或", jv: "utawi" },
  "izin satu hari penuh": { zh: "全天事假", jv: "izin sedina penuh" },
  ", hari tersebut tidak dihitung dan tanggal selesai pelatihan agent diperpanjang secara otomatis.": {
    zh: "，该日不计入培训天数，坐席的培训结束日期将自动顺延。",
    jv: ", dinten kasebat mboten dipunetang lan tanggal rampung pelatihan agent ditambahake kanthi otomatis.",
  },
  "Hari Masuk:": { zh: "出勤日：", jv: "Dinten Mlebet:" },
  "Minggu Libur:": { zh: "周日休假：", jv: "Minggu Libur:" },
  "Hari dilewati": { zh: "天已跳过", jv: "Dinten diliwati" },
  "Total Kalender:": { zh: "日历总天数：", jv: "Total Kalender:" },
  "Selesai Batch:": { zh: "批次结束：", jv: "Rampung Batch:" },
  "Nama Trainer / Instruktur": { zh: "讲师 / 培训师姓名", jv: "Nami Trainer / Instruktur" },
  "Nama trainer pembimbing": { zh: "指导讲师姓名", jv: "Nami trainer pembimbing" },
  "Target Peserta (Headcount)": { zh: "目标学员人数 (HC)", jv: "Target Peserta (Headcount)" },
  "Jumlah Peserta": { zh: "学员人数", jv: "Cacahing Peserta" },
  "Catatan Batch": { zh: "批次备注", jv: "Cathetan Batch" },
  "Catatan tambahan mengenai ruang kelas, silabus, dll...": {
    zh: "教室、大纲等补充说明...",
    jv: "Cathetan tambahan babagan ruang kelas, silabus, lsp...",
  },
  "Simpan Batch": { zh: "保存批次", jv: "Simpen Batch" },
  "Kelola jadwal batch pelatihan agent (maksimal 14 hari kalender).": {
    zh: "管理坐席培训批次日程（最多14个培训日）。",
    jv: "Kelola jadwal batch pelatihan agent (maksimal 14 dinten).",
  },
  "Buat Batch Baru": { zh: "创建新批次", jv: "Damel Batch Enggal" },
  "Cari kode batch, nama, atau trainer...": {
    zh: "搜索批次代码、名称或讲师...",
    jv: "Pados kode batch, nami, utawi trainer...",
  },
  "Semua Status": { zh: "全部状态", jv: "Sedaya Status" },
  "Pilih semua batch yang tampil": { zh: "全选当前显示批次", jv: "Pilih sedaya batch ingkang katon" },
  "Kode & Nama Batch": { zh: "批次代码与名称", jv: "Kode & Nami Batch" },
  "Trainer": { zh: "讲师", jv: "Trainer" },
  "Peserta / Target": { zh: "学员 / 目标", jv: "Peserta / Target" },
  "Lulus Pelatihan": { zh: "培训合格", jv: "Lulus Pelatihan" },
  "Memuat data batch pelatihan...": {
    zh: "正在加载培训批次数据...",
    jv: "Saweg ngemot data batch pelatihan...",
  },
  "Tidak ada batch pelatihan ditemukan.": {
    zh: "未找到培训批次。",
    jv: "Mboten wonten batch pelatihan kapanggih.",
  },
  "Durasi:": { zh: "时长：", jv: "Durasi:" },
  "target": { zh: "目标", jv: "target" },
  "agent": { zh: "坐席", jv: "agent" },
  "Tingkat Kelulusan:": { zh: "合格率：", jv: "Tingkat Kelulusan:" },
  "Kelola & Lihat Peserta Batch": {
    zh: "管理并查看批次学员",
    jv: "Kelola & Pirsani Peserta Batch",
  },
  "Kelola": { zh: "管理", jv: "Kelola" },
  "Ubah Batch Pelatihan": { zh: "修改培训批次", jv: "Owah Batch Pelatihan" },
  "Hapus Batch Pelatihan": { zh: "删除培训批次", jv: "Busak Batch Pelatihan" },
  "Edit data jadwal dan profil batch": { zh: "编辑批次日程与详情", jv: "Sunting jadwal lan profil batch" },
  "Status Batch": { zh: "批次状态", jv: "Status Batch" },
  "Selesai:": { zh: "结束：", jv: "Rampung:" },
  "(Minggu libur)": { zh: "（周日休息）", jv: "(Minggu libur)" },
  "Nama Trainer": { zh: "讲师姓名", jv: "Nami Trainer" },
  "Target Peserta (Agent)": { zh: "目标学员（坐席）", jv: "Target Peserta (Agent)" },
  "Kode Batch:": { zh: "批次代码：", jv: "Kode Batch:" },
  "Nama Batch:": { zh: "批次名称：", jv: "Nami Batch:" },
  "Total Peserta Terdaftar:": { zh: "已报名总人数：", jv: "Total Peserta Kadhaftar:" },
  "peserta terdaftar": { zh: "名已报名学员", jv: "peserta kadhaftar" },
  "Memuat detail batch pelatihan...": {
    zh: "正在加载批次详情...",
    jv: "Saweg ngemot rincian batch pelatihan...",
  },
  "Batch pelatihan tidak ditemukan.": {
    zh: "未找到该培训批次。",
    jv: "Batch pelatihan ora kapanggih.",
  },
  "• Trainer:": { zh: "• 讲师：", jv: "• Trainer:" },
  "Edit Batch": { zh: "编辑批次", jv: "Sunting Batch" },
  "Hapus Batch": { zh: "删除批次", jv: "Busak Batch" },
  "Tambah Agent": { zh: "添加坐席", jv: "Tambah Agent" },
  "Impor Excel": { zh: "导入 Excel", jv: "Impor Excel" },
  "Periode Batch": { zh: "批次周期", jv: "Periode Batch" },
  "Hari Minggu libur & tidak dihitung": {
    zh: "周日休息且不计入天数",
    jv: "Minggu libur & mboten dipunetang",
  },
  "Tahap Tandem": { zh: "搭档阶段", jv: "Tahap Tandem" },
  "Sedang tandem": { zh: "正在搭档中", jv: "Saweg tandem" },
  "Dinyatakan lulus": { zh: "已评定合格", jv: "Dinyatakake lulus" },
  "Tingkat Kelulusan": { zh: "合格率", jv: "Tingkat Kelulusan" },
  "selesai evaluasi": { zh: "已完成评估", jv: "rampung evaluasi" },
  "Belum dinilai": { zh: "尚未评分", jv: "Dereng dinilai" },
  "Periode Pelatihan": { zh: "培训周期", jv: "Periode Pelatihan" },
  "Nilai Post Test": { zh: "结业测试成绩", jv: "Nilai Post Test" },
  "Belum ada agent yang terdaftar di batch ini. Silakan klik \"Tambah Agent\" atau \"Impor Excel\".": {
    zh: "本批次暂无报名坐席，请点击“添加坐席”或“导入 Excel”。",
    jv: "Dereng wonten agent ingkang kadhaftar ing batch punika. Sumangga klik \"Tambah Agent\" utawi \"Impor Excel\".",
  },
  "Edit manual periode pelatihan": { zh: "手动编辑培训周期", jv: "Sunting manual periode pelatihan" },
  "hari masuk": { zh: "个培训日", jv: "dinten mlebet" },
  "hr sakit/izin": { zh: "天病/事假", jv: "dinten sakit/izin" },
  "Keluarkan agent dari batch ini": {
    zh: "将该坐席移出本批次",
    jv: "Wedalaken agent saking batch punika",
  },
  "Edit Periode Pelatihan": { zh: "编辑培训周期", jv: "Sunting Periode Pelatihan" },
  "Total Hari Masuk Efektif:": { zh: "有效培训总天数：", jv: "Total Dinten Mlebet Efektif:" },
  "(Minggu tidak dihitung)": { zh: "（周日不计入）", jv: "(Minggu mboten dipunetang)" },
  "Simpan Periode": { zh: "保存周期", jv: "Simpen Periode" },
  "Input Nilai & Hasil Pelatihan": {
    zh: "录入成绩与培训结果",
    jv: "Isi Nilai & Asil Pelatihan",
  },
  "Nilai Post Test (0 - 100)": { zh: "结业测试成绩 (0 - 100)", jv: "Nilai Post Test (0 - 100)" },
  "Izin Sakit / Izin 1 Hari Penuh (Hari Tidak Masuk)": {
    zh: "病假 / 全天事假（缺勤天数）",
    jv: "Izin Sakit / Izin Sedina Penuh (Dinten Ora Mlebet)",
  },
  "Hari Minggu otomatis tidak dihitung. Izin sakit atau izin satu hari penuh akan otomatis memperpanjang tanggal selesai pelatihan agent.": {
    zh: "周日自动跳过。病假或全天事假将自动延长该坐席的培训结束日期。",
    jv: "Dinten Minggu otomatis mboten dipunetang. Izin sakit utawi izin sedina penuh badhe otomatis nambah tanggal rampung pelatihan agent.",
  },
  "Tanggal Mulai Pelatihan": { zh: "培训开始日期", jv: "Tanggal Wiwit Pelatihan" },
  "Tanggal Selesai Pelatihan": { zh: "培训结束日期", jv: "Tanggal Pungkasan Pelatihan" },
  "Simpan Nilai": { zh: "保存成绩", jv: "Simpen Nilai" },
  "Daftarkan Agent ke Batch": { zh: "将坐席加入批次", jv: "Dhaftarake Agent dhateng Batch" },
  "Pilih satu atau beberapa agent aktif untuk didaftarkan ke": {
    zh: "选择一名或多名在职坐席加入批次",
    jv: "Pilih siji utawi sawetawis agent aktif kangge dipundhaftaraken dhateng",
  },
  "Cari nama agent atau Employee ID...": {
    zh: "搜索坐席姓名或工号...",
    jv: "Pados nami agent utawi Employee ID...",
  },
  "Batalkan Pilihan Semua": { zh: "取消全选", jv: "Batalake Pilihan Sedaya" },
  "Pilih Semua Yang Tersedia": { zh: "全选可用坐席", jv: "Pilih Sedaya Ingkang Kasedhiya" },
  "agent kapilih": { zh: "名坐席已选", jv: "agent kapilih" },
  "Tidak ada agent yang cocok dengan pencarian.": {
    zh: "没有符合搜索条件的坐席。",
    jv: "Mboten wonten agent ingkang cocog karo padosan.",
  },
  "Belum ada master agent aktif.": {
    zh: "暂无活跃的主数据坐席。",
    jv: "Dereng wonten master agent aktif.",
  },
  "Sudah di batch ini": { zh: "已在本批次", jv: "Sampun ana ing batch punika" },
  "Terpilih": { zh: "已选中", jv: "Kapilih" },
  "Perbarui informasi jadwal, target, atau status batch ini.": {
    zh: "更新本批次的日程、目标或状态信息。",
    jv: "Enggalaken informasi jadwal, target, utawi status batch punika.",
  },
  "Nama Program Batch": { zh: "批次项目名称", jv: "Nami Program Batch" },
  "Durasi (Hari Masuk)": { zh: "时长（有效培训日）", jv: "Durasi (Dinten Mlebet)" },
  "14 hari masuk (Hari Minggu libur & tidak dihitung)": {
    zh: "14个有效日（周日休息不计入）",
    jv: "14 dinten mlebet (Minggu libur & mboten dipunetang)",
  },
  "Apakah Anda yakin ingin menghapus batch pelatihan ini?": {
    zh: "您确定要删除该培训批次吗？",
    jv: "Apa panjenengan yakin arep mbusak batch pelatihan punika?",
  },
  "Menghapus batch ini akan menghapus seluruh data pendaftaran & riwayat training peserta di dalam batch ini secara permanen dari sistem.": {
    zh: "删除该批次将永久删除批次内所有学员的报名及培训历史记录。",
    jv: "Mbusek batch punika badhe mbusak sedaya data pendaftaran & riwayat training peserta ing batch punika kanthi permanen.",
  },
  "Hapus Permanen": { zh: "永久删除", jv: "Busak Permanen" },
  "Inggih, Hapus Batch": { zh: "确认删除批次", jv: "Inggih, Busak Batch" },
  "Keluarkan Agent dari Batch": { zh: "将坐席移出批次", jv: "Wedalaken Agent saking Batch" },
  "Apakah Anda yakin ingin mengeluarkan agent ini dari": {
    zh: "您确定要将该坐席移出",
    jv: "Apa panjenengan yakin arep ngedalaken agent punika saking",
  },
  "Status Saat Ini:": { zh: "当前状态：", jv: "Status Samenika:" },
  "Tindakan ini akan menghapus riwayat kepesertaan training agent pada batch ini. Data profil master agent di sistem tetap aman.": {
    zh: "此操作仅删除坐席在本批次的培训参与记录，系统中的坐席主数据资料不受影响。",
    jv: "Tindakan punika badhe mbusak riwayat kepesertaan training agent ing batch punika. Data profil master agent tetep aman.",
  },
  "Keluarkan Agent": { zh: "移出坐席", jv: "Wedalaken Agent" },
  "Belum ditentukan": { zh: "尚未指定", jv: "Dereng dipuntemtokaken" },

  // === Workforce Allocation ===
  "Perencanaan Alokasi Agent Tandem": {
    zh: "搭档坐席调配规划",
    jv: "Perencanaan Alokasi Agent Tandem",
  },
  "Input & edit jumlah actual tim dan jumlah agent yang ditetapkan untuk melihat tim mana yang membutuhkan agent tandem.": {
    zh: "录入并调整团队实际人数与定编人数，以识别急需搭档坐席的团队。",
    jv: "Isi & sunting jumlah actual tim lan jumlah agent ingkang dipuntetepaken kangge mirsani tim endi ingkang mbetahaken agent tandem.",
  },
  "Tanggal Mulai:": { zh: "开始日期：", jv: "Tanggal Wiwit:" },
  "Agent Lulus Siap Tandem (Pool)": {
    zh: "合格待调配坐席池",
    jv: "Agent Lulus Siap Tandem (Pool)",
  },
  "Tersedia untuk ditempatkan": { zh: "可供分配人数", jv: "Kasedhiya kangge dipunpapanaken" },
  "Total Rencana Dialokasikan": { zh: "计划分配总数", jv: "Total Rencana Dialokasikake" },
  "Total Kebutuhan Tandem (Kekurangan HC)": {
    zh: "搭档总需求（缺口人力）",
    jv: "Total Kebutuhan Tandem (Kurange HC)",
  },
  "Dihitung dari selisih Target & Realisasi tim": {
    zh: "根据团队目标与实际人数差额计算",
    jv: "Diitung saking selisih Target & Realisasi tim",
  },
  "Tabel Alokasi Tim & Kebutuhan Tandem": {
    zh: "团队调配与搭档需求表",
    jv: "Tabel Alokasi Tim & Kebutuhan Tandem",
  },
  "*Anda dapat mengubah Jumlah Ditetapkan dan Realisasi secara langsung pada kolom tabel di bawah": {
    zh: "*您可以直接在下方表格栏位修改定编人数和实际人数",
    jv: "*Panjenengan bisa nggantos Jumlah Ditetapake lan Realisasi langsung ing kolom tabel ing ngisor punika",
  },
  "Aplikasi / Tim & Team Leader": {
    zh: "应用 / 团队与团队长",
    jv: "Aplikasi / Tim & Team Leader",
  },
  "1. Jumlah Ditetapkan (Target)": {
    zh: "1. 定编人数（目标）",
    jv: "1. Jumlah Ditetapake (Target)",
  },
  "2. Jumlah Realisasi Saat Ini": {
    zh: "2. 当前实际人数",
    jv: "2. Jumlah Realisasi Samenika",
  },
  "Alokasikan Agent": { zh: "分配坐席", jv: "Alokasikake Agent" },
  "Proyeksi Realisasi": { zh: "预计实际人数", jv: "Proyeksi Realisasi" },
  "Sisa Kebutuhan": { zh: "剩余缺口", jv: "Sisa Kebutuhan" },
  "Memuat data tim dan alokasi tandem...": {
    zh: "正在加载团队及搭档调配数据...",
    jv: "Saweg ngemot data tim lan alokasi tandem...",
  },
  "Edit kuota yang ditetapkan": { zh: "编辑定编配额", jv: "Sunting kuota ingkang dipuntetepaken" },
  "Edit jumlah personil riil saat ini": { zh: "编辑当前实际人数", jv: "Sunting jumlah personil nyata samenika" },
  "Terpenuhi (0)": { zh: "已满足 (0)", jv: "Kecukupan (0)" },
  "Tentukan jumlah agent tandem yang dialokasikan": {
    zh: "设置计划分配的搭档坐席数量",
    jv: "Temtokake jumlah agent tandem ingkang dipunalokasikaken",
  },
  "0 (Lengkap)": { zh: "0（已满编）", jv: "0 (Lengkap)" },
  "Menyimpan alokasi akan langsung memperbarui jumlah actual tim dan menambahkan penugasan tandem ke database.": {
    zh: "保存分配后将立即更新团队实际人数，并在数据库中生成搭档分配记录。",
    jv: "Nyimpen alokasi badhe langsung nganyari jumlah actual tim lan nambah penugasan tandem dhateng database.",
  },
  "Menyimpan Alokasi & Headcount...": {
    zh: "正在保存分配与人力数据...",
    jv: "Saweg nyimpen Alokasi & Headcount...",
  },
  "Simpan Perubahan Headcount": { zh: "保存人力更改", jv: "Simpen Owah-owahan Headcount" },
  "Kelola Penugasan Individual →": {
    zh: "管理个人分配 →",
    jv: "Kelola Penugasan Individual →",
  },
  "Batch Asal": { zh: "所属批次", jv: "Batch Asal" },

  // === Workforce Assignments ===
  "Penugasan Tim & Tandem": {
    zh: "团队与搭档分配",
    jv: "Penugasan Tim & Tandem",
  },
  "Pantau penugasan tandem agent operasional dan riwayat mutasi antar tim.": {
    zh: "监控运营坐席的搭档分配与跨团队调动历史。",
    jv: "Pantau penugasan tandem agent operasional lan riwayat mutasi antar tim.",
  },
  "Rencana Alokasi Massal": { zh: "批量调配计划", jv: "Rencana Alokasi Massal" },
  "Alokasi Agent Baru (Tandem)": {
    zh: "新增坐席分配（搭档）",
    jv: "Alokasi Agent Enggal (Tandem)",
  },
  "Cari Employee ID, nama agent, tim, atau Team Leader...": {
    zh: "搜索工号、坐席姓名、团队或团队长...",
    jv: "Pados Employee ID, nami agent, tim, utawi Team Leader...",
  },
  "Semua Penugasan": { zh: "全部分配记录", jv: "Sedaya Penugasan" },
  "Penugasan Aktif": { zh: "生效中分配", jv: "Penugasan Aktif" },
  "Selesai / Berakhir": { zh: "已结束", jv: "Rampung / Pungkasan" },
  "Memuat data penugasan tim...": {
    zh: "正在加载团队分配数据...",
    jv: "Saweg ngemot data penugasan tim...",
  },
  "Tidak ada penugasan yang ditemukan.": {
    zh: "未找到分配记录。",
    jv: "Mboten wonten penugasan ingkang kapanggih.",
  },
  "Transfer Tim": { zh: "团队调动", jv: "Transfer Tim" },
  "Akhiri": { zh: "结束", jv: "Pungkasi" },
  "Transfer Penugasan Tim": { zh: "团队分配调动", jv: "Transfer Penugasan Tim" },
  "Mutasikan": { zh: "将", jv: "Mutasikake" },
  "ke tim baru.": { zh: "调动至新团队。", jv: "dhateng tim enggal." },
  "Pilih Tim Tujuan": { zh: "选择目标团队", jv: "Pilih Tim Tujuan" },
  "Belum ada tim alternatif lain untuk tujuan mutasi. Silakan buat tim baru terlebih dahulu.": {
    zh: "暂无其他可选目标团队，请先创建新团队。",
    jv: "Dereng wonten tim liyane kangge tujuan mutasi. Sumangga damel tim enggal rumiyin.",
  },
  "-- Pilih Tim Baru --": { zh: "-- 请选择新团队 --", jv: "-- Pilih Tim Enggal --" },
  "Tanggal Efektif Transfer": { zh: "调动生效日期", jv: "Tanggal Efektif Transfer" },
  "Alasan / Catatan Transfer": { zh: "调动原因 / 备注", jv: "Alasan / Cathetan Transfer" },
  "Konfirmasi Transfer": { zh: "确认调动", jv: "Konfirmasi Transfer" },
  "Akhiri Penugasan Tim": { zh: "结束团队分配", jv: "Pungkasi Penugasan Tim" },
  "Akhiri penugasan aktif": { zh: "结束当前生效分配", jv: "Pungkasi penugasan aktif" },
  "di": { zh: "所在团队", jv: "ing" },
  "Alasan Pengakhiran": { zh: "结束原因", jv: "Alasan Mungkasi" },
  "Akhiri Penugasan": { zh: "结束分配", jv: "Pungkasi Penugasan" },
  "Tugaskan agent baru atau lulusan pelatihan untuk program tandem di tim operasional.": {
    zh: "将新坐席或结业坐席分配至运营团队进行搭档。",
    jv: "Tugasake agent enggal utawi lulusan pelatihan kangge program tandem ing tim operasional.",
  },
  "Pilih Agent (Kandidat Tandem)": {
    zh: "选择坐席（搭档候选人）",
    jv: "Pilih Agent (Kandidat Tandem)",
  },
  "Memuat daftar kandidat agent...": {
    zh: "正在加载候选坐席列表...",
    jv: "Saweg ngemot daftar kandidat agent...",
  },
  "Seluruh agent aktif saat ini telah memiliki tim penugasan aktif. Tidak ada agent yang siap dialokasikan.": {
    zh: "目前所有在职坐席均已有团队分配，暂无待分配坐席。",
    jv: "Sedaya agent aktif samenika sampun gadhah tim penugasan aktif. Mboten wonten agent ingkang siap dipunalokasikaken.",
  },
  "Tim Operasional Target": { zh: "目标运营团队", jv: "Tim Operasional Target" },
  "+ Buat Tim Baru": { zh: "+ 新建团队", jv: "+ Damel Tim Enggal" },
  "Memuat daftar tim operasional...": {
    zh: "正在加载运营团队列表...",
    jv: "Saweg ngemot daftar tim operasional...",
  },
  "Belum ada data tim operasional yang terdaftar": {
    zh: "尚未注册任何运营团队数据",
    jv: "Dereng wonten data tim operasional ingkang kadhaftar",
  },
  "Kandidat agent hanya dapat dialokasikan jika sudah ada minimal 1 tim operasional aktif di sistem.": {
    zh: "系统中至少需要有1个活跃的运营团队才可分配坐席。",
    jv: "Kandidat agent namung bisa dipunalokasikaken menawi sampun wonten minimal 1 tim operasional aktif ing sistem.",
  },
  "+ Tambah Tim Cepat Langsung": { zh: "+ 快速新建团队", jv: "+ Tambah Tim Cepet Langsung" },
  "Buka Menu Tim & Manpower": {
    zh: "打开团队与人力菜单",
    jv: "Bikak Menu Tim & Manpower",
  },
  "Tanggal Mulai Penugasan": { zh: "分配开始日期", jv: "Tanggal Wiwit Penugasan" },
  "Jenis Penugasan": { zh: "分配类型", jv: "Jenis Penugasan" },
  "Tandem (Rekomendasi Pelatihan)": {
    zh: "搭档实训（培训推荐）",
    jv: "Tandem (Rekomendasi Pelatihan)",
  },
  "Penugasan Ulang (Reassignment)": {
    zh: "重新分配 (Reassignment)",
    jv: "Penugasan Maneh (Reassignment)",
  },
  "Mutasi (Transfer Tim)": { zh: "调动（跨团队调转）", jv: "Mutasi (Transfer Tim)" },
  "Catatan / Keterangan Penugasan": { zh: "分配备注说明", jv: "Cathetan / Keterangan Penugasan" },
  "Agent akan aktif sebagai personil di tim tersebut mulai tanggal efektif dan langsung tercatat pada daftar presensi harian tim.": {
    zh: "坐席将自生效日起成为该团队正式成员，并同步显示在团队每日考勤名单中。",
    jv: "Agent badhe aktif minangka personil ing tim kasebat wiwit tanggal efektif lan langsung kacathet ing daftar presensi saben dinten tim.",
  },
  "Konfirmasi Alokasi Tandem": { zh: "确认搭档分配", jv: "Konfirmasi Alokasi Tandem" },
  "Tambah Tim Operasional Baru": { zh: "新增运营团队", jv: "Tambah Tim Operasional Enggal" },
  "Buat tim operasional dengan cepat untuk tujuan penugasan tandem ini.": {
    zh: "快速创建用于本次搭档分配的运营团队。",
    jv: "Damel tim operasional kanthi cepet kangge tujuan penugasan tandem punika.",
  },
  "Nama Tim": { zh: "团队名称", jv: "Nami Tim" },
  "Kode Tim": { zh: "团队代码", jv: "Kode Tim" },
  "Otomatis diisi jika kosong": { zh: "留空将自动生成", jv: "Otomatis diisi menawi kosong" },
  "Target Headcount (HC)": { zh: "目标人力编制 (HC)", jv: "Target Headcount (HC)" },
  "Nama Team Leader (Opsional)": {
    zh: "团队长姓名（可选）",
    jv: "Nami Team Leader (Opsional)",
  },
  "Simpan & Pilih Tim": { zh: "保存并选择团队", jv: "Simpen & Pilih Tim" },

  // === Workforce Attendance ===
  "Edit dan catat presensi harian per tanggal langsung menggunakan data dari Master Data Agent.": {
    zh: "基于坐席主数据按日期直接录入与修改每日考勤。",
    jv: "Sunting lan cathet presensi saben dinten saben tanggal langsung ngginakaken data saking Master Data Agent.",
  },
  "Input Massal dari Master Data": {
    zh: "从主数据批量录入",
    jv: "Isi Massal saking Master Data",
  },
  "Hari sebelumnya": { zh: "前一天", jv: "Dinten saderengipun" },
  "Hari berikutnya": { zh: "后一天", jv: "Dinten salajengipun" },
  "Semua Tim Operasional": { zh: "全部运营团队", jv: "Sedaya Tim Operasional" },
  "Belum Ada Tim": { zh: "暂无团队", jv: "Dereng Wonten Tim" },
  "Belum ada data tim operasional di menu": {
    zh: "此菜单中暂无运营团队数据：",
    jv: "Dereng wonten data tim operasional ing menu",
  },
  ". Buat minimal 1 tim terlebih dahulu agar presensi dapat disimpan.": {
    zh: "。请先至少创建1个团队以便保存考勤。",
    jv: ". Damel minimal 1 tim rumiyin supaya presensi bisa dipunsimpen.",
  },
  "Master Data Agent Aktif": { zh: "活跃主数据坐席", jv: "Master Data Agent Aktif" },
  "Hadir (Tepat Waktu / Terlambat)": {
    zh: "出勤（准时 / 迟到）",
    jv: "Rawuh (Tepat Wektu / Kasep)",
  },
  "Tercatat hadir bertugas": { zh: "已记录到岗出勤", jv: "Kacathet rawuh tugas" },
  "Tingkat Presensi": { zh: "出勤率", jv: "Tingkat Presensi" },
  "agent tercatat/terjadwal": { zh: "名坐席已记录/排班", jv: "agent kacathet/kajadwal" },
  "Perubahan / Belum Disimpan": { zh: "未保存更改", jv: "Owah-owahan / Dereng Disimpen" },
  "Siap dikonfirmasi & disimpan": {
    zh: "可确认并保存",
    jv: "Siap dikonfirmasi & dipunsimpen",
  },
  "Tandai Cepat Tampil:": { zh: "快捷批量标记：", jv: "Tandha Cepet Katon:" },
  "Semua Hadir": { zh: "全部出勤", jv: "Sedaya Rawuh" },
  "Semua Libur Rutin": { zh: "全部常规休息", jv: "Sedaya Libur Rutin" },
  "*Jam masuk standar 08:00 — lebih dari 08:00 otomatis ditandai Terlambat.": {
    zh: "*标准上班时间为 08:00 — 超过 08:00 将自动标记为迟到。",
    jv: "*Jam mlebet standar 08:00 — langkung saking 08:00 otomatis dipuntandhani Kasep.",
  },
  "Status Kehadiran": { zh: "出勤状态", jv: "Status Kehadiran" },
  "Jam Masuk": { zh: "上班打卡时间", jv: "Jam Mlebet" },
  "Status Simpan": { zh: "保存状态", jv: "Status Simpen" },
  "Memuat data Master Agent dan presensi tanggal": {
    zh: "正在加载坐席主数据与考勤记录：",
    jv: "Saweg ngemot data Master Agent lan presensi tanggal",
  },
  "Tidak ada agent yang sesuai dengan filter pada tanggal ini.": {
    zh: "该日期下无符合筛选条件的坐席。",
    jv: "Mboten wonten agent ingkang cocog karo filter ing tanggal punika.",
  },
  "Master Data": { zh: "主数据", jv: "Master Data" },
  "-- Pilih Tim --": { zh: "-- 请选择团队 --", jv: "-- Pilih Tim --" },
  "-- Belum Dicatat --": { zh: "-- 未记录 --", jv: "-- Dereng Kacathet --" },
  "Keterangan...": { zh: "备注...", jv: "Keterangan..." },
  "Diedit (Belum Simpan)": { zh: "已修改（未保存）", jv: "Disunting (Dereng Simpen)" },
  "Tersimpan": { zh: "已保存", jv: "Kesimpen" },
  "Belum Tercatat": { zh: "未记录", jv: "Dereng Kacathet" },
  "Simpan presensi agent ini": { zh: "保存该坐席考勤", jv: "Simpen presensi agent punika" },
  "Hapus presensi tanggal ini": { zh: "删除本日考勤", jv: "Busak presensi tanggal punika" },
  "Simpan Semua Absensi": { zh: "保存全部考勤", jv: "Simpen Sedaya Absensi" },
  "Input Presensi dari Master Data Agent": {
    zh: "从坐席主数据批量录入考勤",
    jv: "Isi Presensi saking Master Data Agent",
  },
  "Pilih beberapa agent sekaligus untuk dicatat presensinya pada tanggal": {
    zh: "选择多名坐席并为其记录考勤，日期：",
    jv: "Pilih sawetawis agent sekaligus kangge dipuncathet presensine ing tanggal",
  },
  "Jam Masuk (Standar 08:00)": { zh: "上班时间（标准 08:00）", jv: "Jam Mlebet (Standar 08:00)" },
  "Tidak ada agent ditemukan di Master Data.": {
    zh: "主数据中未找到坐席。",
    jv: "Mboten wonten agent kapanggih ing Master Data.",
  },
  "Sudah Tercatat": { zh: "已记录", jv: "Sampun Kacathet" },

  // === Free Agents ===
  "Daftar Free Agent yang diisi manual dari Master Data Agent dan siap dialokasikan ke tim operasional.": {
    zh: "从坐席主数据手动维护的自由坐席名单，随时可分配至运营团队。",
    jv: "Daftar Free Agent ingkang diisi manual saking Master Data Agent lan siap dipunalokasikaken dhateng tim operasional.",
  },
  "Lihat Penugasan Tandem": { zh: "查看搭档分配", jv: "Pirsani Penugasan Tandem" },
  "Tambah dari Master Data": { zh: "从主数据添加", jv: "Tambah saking Master Data" },
  "Total Free Agent": { zh: "自由坐席总数", jv: "Total Free Agent" },
  "Siap ditempatkan ke tim": { zh: "待分配至运营团队", jv: "Siap dipunpapanaken dhateng tim" },
  "Dinyatakan lulus penuh": { zh: "已完全通过培训", jv: "Dinyatakake lulus penuh" },
  "Cari Employee ID atau nama agent...": {
    zh: "搜索工号或坐席姓名...",
    jv: "Pados Employee ID utawi nami agent...",
  },
  "Pilih semua free agent": { zh: "全选自由坐席", jv: "Pilih sedaya free agent" },
  "Status Penempatan": { zh: "分配状态", jv: "Status Penempatan" },
  "Memuat daftar Free Agent...": {
    zh: "正在加载自由坐席列表...",
    jv: "Saweg ngemot daftar Free Agent...",
  },
  "Belum ada data Free Agent. Klik \"Tambah dari Master Data\" atau pilih tim FREE AGENT pada Master Data Agent.": {
    zh: "暂无自由坐席数据，请点击“从主数据添加”或在坐席主数据中将团队设为 FREE AGENT。",
    jv: "Dereng wonten data Free Agent. Klik \"Tambah saking Master Data\" utawi pilih tim FREE AGENT ing Master Data Agent.",
  },
  "Tidak ada Free Agent yang sesuai dengan filter pencarian.": {
    zh: "暂无符合筛选条件的自由坐席。",
    jv: "Mboten wonten Free Agent ingkang cocog karo filter padosan.",
  },
  "FREE AGENT (Siap Alokasi)": { zh: "自由坐席（待分配）", jv: "FREE AGENT (Siap Alokasi)" },
  "Keluarkan dari daftar Free Agent": {
    zh: "从自由坐席名单移除",
    jv: "Wedalaken saking daftar Free Agent",
  },
  "Alokasikan ke Tim": { zh: "分配至团队", jv: "Alokasikake dhateng Tim" },
  "Tambah Free Agent dari Master Data Agent": {
    zh: "从坐席主数据添加自由坐席",
    jv: "Tambah Free Agent saking Master Data Agent",
  },
  "Pilih agent dari Master Data untuk dimasukkan ke daftar Free Agent (tim agent akan diperbarui ke FREE AGENT).": {
    zh: "从主数据选择坐席加入自由坐席名单（坐席团队将同步更新为 FREE AGENT）。",
    jv: "Pilih agent saking Master Data kangge dipunlebetaken dhateng daftar Free Agent (tim agent badhe dipunanyari dados FREE AGENT).",
  },
  "Tanggal Efektif Free Agent": {
    zh: "自由坐席生效日期",
    jv: "Tanggal Efektif Free Agent",
  },
  "Semua Master Data": { zh: "全部主数据", jv: "Sedaya Master Data" },
  "Lulus / Tandem": { zh: "合格 / 搭档", jv: "Lulus / Tandem" },
  "Sedang di Tim TRAINING": { zh: "当前处于 TRAINING 团队", jv: "Saweg wonten ing Tim TRAINING" },
  "Cari nama agent, Employee ID, batch, atau tim saat ini...": {
    zh: "搜索坐席姓名、工号、批次或当前团队...",
    jv: "Pados nami agent, Employee ID, batch, utawi tim samenika...",
  },
  "Sudah Free Agent": { zh: "已是自由坐席", jv: "Sampun dados Free Agent" },
  "Belum Bertim": { zh: "尚未分配团队", jv: "Dereng Gadhah Tim" },
  "Alokasikan Free Agent ke Tim Operasional": {
    zh: "将自由坐席分配至运营团队",
    jv: "Alokasikake Free Agent dhateng Tim Operasional",
  },
  "-- Pilih Tim Operasional --": {
    zh: "-- 请选择运营团队 --",
    jv: "-- Pilih Tim Operasional --",
  },
  "Tandem (Lulusan Pelatihan)": {
    zh: "搭档实训（培训结业）",
    jv: "Tandem (Lulusan Pelatihan)",
  },

  // === Workforce Teams & Team Detail ===
  "Pengelompokan tim & aplikasi berdasarkan Team Leader, target kuota, dan kebutuhan tandem agent.": {
    zh: "按团队长分组展示团队与应用、目标编制及搭档坐席需求。",
    jv: "Klompok tim & aplikasi adhedhasar Team Leader, target kuota, lan kebutuhan tandem agent.",
  },
  "Alokasi Tandem": { zh: "搭档分配", jv: "Alokasi Tandem" },
  "Buat Tim / Aplikasi Baru": { zh: "新建团队 / 应用", jv: "Damel Tim / Aplikasi Enggal" },
  "Total Kuota Target": { zh: "目标编制总计", jv: "Total Kuota Target" },
  "Cari nama Team Leader, nama tim, aplikasi, atau kode tim...": {
    zh: "搜索团队长姓名、团队名称、应用或团队代码...",
    jv: "Pados nami Team Leader, nami tim, aplikasi, utawi kode tim...",
  },
  "Tabel Semua Tim": { zh: "全部团队列表", jv: "Tabel Sedaya Tim" },
  "Memuat data tim dan pengelompokan Team Leader...": {
    zh: "正在加载团队及团队长分组数据...",
    jv: "Saweg ngemot data tim lan klompok Team Leader...",
  },
  "Belum ada data tim atau team leader yang ditemukan.": {
    zh: "暂无团队或团队长数据。",
    jv: "Dereng wonten data tim utawi team leader ingkang kapanggih.",
  },
  "Menangani portofolio tim & aplikasi operasional di bawah pengawasan Team Leader ini.": {
    zh: "负责该团队长所管理的运营团队与应用业务。",
    jv: "Nangani portofolio tim & aplikasi operasional ing sangisore pengawasan Team Leader punika.",
  },
  "Tambah tim atau aplikasi baru untuk leader ini": {
    zh: "为该团队长新增团队或应用",
    jv: "Tambah tim utawi aplikasi enggal kangge leader punika",
  },
  "+ Tim/Aplikasi": { zh: "+ 团队/应用", jv: "+ Tim/Aplikasi" },
  "Pilih semua tim di grup ini": { zh: "全选该组内团队", jv: "Pilih sedaya tim ing grup punika" },
  "Over": { zh: "超编", jv: "Langkung" },
  "Optimal (0)": { zh: "满编 (0)", jv: "Optimal (0)" },
  "Edit tim / aplikasi": { zh: "编辑团队 / 应用", jv: "Sunting tim / aplikasi" },
  "Hapus tim": { zh: "删除团队", jv: "Busak tim" },
  "Pilih semua tim yang tampil": { zh: "全选当前显示团队", jv: "Pilih sedaya tim ingkang katon" },
  "Memuat data tim dan headcount...": {
    zh: "正在加载团队与人力编制数据...",
    jv: "Saweg ngemot data tim lan headcount...",
  },
  "Tidak ada tim yang ditemukan.": { zh: "未找到团队。", jv: "Mboten wonten tim kapanggih." },
  "Edit nama tim dan jumlah agent": {
    zh: "编辑团队名称与坐席人数",
    jv: "Sunting nami tim lan jumlah agent",
  },
  "Edit Tim & Jumlah Agent": {
    zh: "编辑团队与坐席人数",
    jv: "Sunting Tim & Jumlah Agent",
  },
  "Perbarui data Team Leader, aplikasi/tim, kode tim, dan kuota agent.": {
    zh: "更新团队长、应用/团队、团队代码及坐席编制配额。",
    jv: "Enggalaken data Team Leader, aplikasi/tim, kode tim, lan kuota agent.",
  },
  "Nama Team Leader": { zh: "团队长姓名", jv: "Nami Team Leader" },
  "Ketik manual nama Team Leader": { zh: "手动输入团队长姓名", jv: "Ketik manual nami Team Leader" },
  "Pengelompokan tim & manpower dikelompokkan berdasarkan nama ini.": {
    zh: "团队与人力汇总将按该姓名进行分组。",
    jv: "Klompok tim & manpower diklompokake adhedhasar nami punika.",
  },
  "Nama aplikasi atau tim operasional yang dihandle.": {
    zh: "所负责的应用或运营团队名称。",
    jv: "Nami aplikasi utawi tim operasional ingkang dipuntangani.",
  },
  "Kode singkatan tim operasional (masukkan \"-\" jika tanpa kode tim).": {
    zh: "运营团队简称代码（若无请输入 \"-\"）。",
    jv: "Kode cekakan tim operasional (lebetaken \"-\" menawi tanpa kode tim).",
  },
  "Kuota ideal tim": { zh: "团队理想定编", jv: "Kuota ideal tim" },
  "Jumlah Actual Saat Ini": { zh: "当前实际人数", jv: "Jumlah Actual Samenika" },
  "Personil riil bertugas": { zh: "实际在岗人数", jv: "Personil nyata ingkang tugas" },
  "Kebutuhan Tandem:": { zh: "搭档需求：", jv: "Kebutuhan Tandem:" },
  "Deskripsi / Catatan Tambahan": { zh: "描述 / 附加备注", jv: "Deskripsi / Cathetan Tambahan" },
  "Input manual nama Team Leader, tim, serta aplikasi yang di-handle.": {
    zh: "手动录入团队长姓名、团队及其负责的应用。",
    jv: "Isi manual nami Team Leader, tim, sarta aplikasi ingkang dipuntangani.",
  },
  "Aplikasi atau tim operasional yang di-handle oleh Team Leader ini.": {
    zh: "由该团队长负责的应用或运营团队。",
    jv: "Aplikasi utawi tim operasional ingkang dipuntangani dening Team Leader punika.",
  },
  "Otomatis diisi \"-\" jika kosong": {
    zh: "留空将自动填为 \"-\"",
    jv: "Otomatis diisi \"-\" menawi kosong",
  },
  "Simpan Tim & Aplikasi": { zh: "保存团队与应用", jv: "Simpen Tim & Aplikasi" },
  "Hapus Tim Operasional": { zh: "删除运营团队", jv: "Busak Tim Operasional" },
  "Hapus Tim Sekarang": { zh: "立即删除团队", jv: "Busak Tim Samenika" },
  "Tim Terpilih": { zh: "已选团队", jv: "Tim Kapilih" },
  "Belum Ditentukan": { zh: "尚未指定", jv: "Dereng Ditemtokake" },
  "Memuat detail tim...": { zh: "正在加载团队详情...", jv: "Saweg ngemot rincian tim..." },
  "Tim tidak ditemukan.": { zh: "未找到该团队。", jv: "Tim ora kapanggih." },
  "Kembali ke daftar tim": { zh: "返回团队列表", jv: "Wangsul dhateng daftar tim" },
  "Team Leader:": { zh: "团队长：", jv: "Team Leader:" },
  "Hapus Tim": { zh: "删除团队", jv: "Busak Tim" },
  "Edit Data & Headcount Tim": {
    zh: "编辑团队资料与人力编制",
    jv: "Sunting Data & Headcount Tim",
  },
  "Kuota ideal yang ditentukan": { zh: "设定的理想定编", jv: "Kuota ideal ingkang dipuntemtokaken" },
  "Personil aktif bertugas": { zh: "当前在岗人员", jv: "Personil aktif ingkang tugas" },
  "Kekurangan personil tandem": { zh: "搭档人员缺口", jv: "Kurange personil tandem" },
  "Pemenuhan Headcount": { zh: "人力配置达成率", jv: "Kecukupan Headcount" },
  "Alokasikan agent tandem ke tim ini →": {
    zh: "分配搭档坐席到此团队 →",
    jv: "Alokasikake agent tandem dhateng tim punika →",
  },
  "Tanggal Mulai Tandem": { zh: "搭档开始日期", jv: "Tanggal Wiwit Tandem" },
  "Belum ada agent yang ditugaskan ke tim ini.": {
    zh: "暂无坐席分配至此团队。",
    jv: "Dereng wonten agent ingkang dipuntugasaken dhateng tim punika.",
  },
  "Transfer / Kelola": { zh: "调动 / 管理", jv: "Transfer / Kelola" },
  "Edit Tim & Headcount": { zh: "编辑团队与编制", jv: "Sunting Tim & Headcount" },
  "Perbarui nama tim, kuota agent yang ditetapkan, dan jumlah actual saat ini.": {
    zh: "更新团队名称、目标定编人数与当前实际人数。",
    jv: "Enggalaken nami tim, kuota agent ingkang dipuntetepaken, lan jumlah actual samenika.",
  },
  "Deskripsi Tim": { zh: "团队描述", jv: "Deskripsi Tim" },
  "Tindakan ini permanen. Anda akan dialihkan kembali ke daftar tim.": {
    zh: "此操作不可撤销，完成后将返回团队列表。",
    jv: "Tindakan punika permanen. Panjenengan badhe dipunalihaken wangsul dhateng daftar tim.",
  },

  // === Split JSX fragments, modal placeholders & remaining strings ===
  "Actual HC": { zh: "实际人力 (HC)", jv: "Actual HC" },
  "Belum Ada": { zh: "暂无", jv: "Dereng Wonten" },
  "kapilih": { zh: "已选", jv: "kapilih" },
  "kapilih)": { zh: "已选)", jv: "kapilih)" },
  "Agent)": { zh: "名坐席)", jv: "Agent)" },
  "agent)": { zh: "名坐席)", jv: "agent)" },
  "baris)": { zh: "行)", jv: "baris)" },
  "tersedia) --": { zh: "可用) --", jv: "sumadya) --" },
  "tim tersedia) --": { zh: "个团队可用) --", jv: "tim sumadya) --" },
  "hari masuk)": { zh: "个培训日)", jv: "dinten mlebet)" },
  "tim di Tim & Manpower": { zh: "个团队至“团队与人力”中", jv: "tim ing Tim & Manpower" },
  "Semua notifikasi (": { zh: "全部通知 (", jv: "Sedaya notifikasi (" },
  ") →": { zh: ") →", jv: ") →" },
  "Over (+": { zh: "超编 (+", jv: "Langkung (+" },
  "Pilih Semua (": { zh: "全选 (", jv: "Pilih Sedaya (" },
  "Hapus Terpilih (": { zh: "删除所选 (", jv: "Busak Ingkang Kapilih (" },
  "Preview Validasi (": { zh: "校验预览 (", jv: "Pratinjau Validasi (" },
  "Konfirmasi Impor (": { zh: "确认导入 (", jv: "Konfirmasi Impor (" },
  "Daftar Peserta Agent (": { zh: "参训坐席名单 (", jv: "Daftar Peserta Agent (" },
  "Daftar Personil Tim Aktif (": { zh: "活跃团队成员 (", jv: "Daftar Personil Tim Aktif (" },
  "Daftar Agent Siap Tandem Tersedia (": { zh: "可用搭档坐席 (", jv: "Daftar Agent Siap Tandem Kasedhiya (" },
  "Semua Master Data Agent (": { zh: "全部主数据坐席 (", jv: "Sedaya Master Data Agent (" },
  "Terjadwal / Tercatat (": { zh: "已排班 / 已记录 (", jv: "Kajadwal / Kacathet (" },
  "Pilih Agent (": { zh: "选择坐席 (", jv: "Pilih Agent (" },
  "Simpan Presensi (": { zh: "保存考勤 (", jv: "Simpen Presensi (" },
  "Keluarkan (": { zh: "移出 (", jv: "Wedalaken (" },
  "Alokasikan Terpilih (": { zh: "分配所选 (", jv: "Alokasikake Ingkang Kapilih (" },
  "Tambahkan (": { zh: "添加 (", jv: "Tambahake (" },
  "Menambahkan (": { zh: "正在添加 (", jv: "Saweg nambahaken (" },
  "Konfirmasi Alokasi (": { zh: "确认分配 (", jv: "Konfirmasi Alokasi (" },
  "-- Pilih Agent (": { zh: "-- 选择坐席 (", jv: "-- Pilih Agent (" },
  "-- Pilih Tim Target (": { zh: "-- 选择目标团队 (", jv: "-- Pilih Tim Target (" },
  "Edit manual data master agent (": { zh: "手动编辑坐席主数据 (", jv: "Sunting manual data master agent (" },
  "Sisa pool:": { zh: "剩余待分配：", jv: "Sisa pool:" },
  "Hitung": { zh: "按", jv: "Etang" },
  "Tambahkan": { zh: "添加", jv: "Tambahake" },
  "ke Batch": { zh: "到批次", jv: "dhateng Batch" },
  "Tambahkan otomatis +": { zh: "自动增加 +", jv: "Tambahake otomatis +" },
  "Menghapus": { zh: "删除", jv: "Mbusek" },
  "ini akan menghapus riwayat pelatihan, data absensi harian, dan alokasi tim yang bersangkutan secara permanen dari sistem.": {
    zh: "将从系统中永久删除其培训记录、每日考勤及团队分配数据。",
    jv: "punika badhe mbusak riwayat pelatihan, data absensi saben dinten, lan alokasi tim kanthi permanen saking sistem.",
  },
  "ini akan menghapus riwayat pelatihan peserta di dalam": {
    zh: "将删除其中学员的培训记录：",
    jv: "punika badhe mbusak riwayat pelatihan peserta wonten ing",
  },
  "ini secara permanen dari sistem.": {
    zh: "将从系统中永久删除。",
    jv: "punika kanthi permanen saking sistem.",
  },
  ". Hari": { zh: "。其中", jv: ". Dinten" },
  "Terapkan periode ini ke seluruh peserta batch (": {
    zh: "将此周期应用于本批次全部学员 (",
    jv: "Terapake periode punika dhateng sedaya peserta batch (",
  },
  "Jadwal pelatihan dihitung berdasarkan": {
    zh: "培训日程按以下标准计算：",
    jv: "Jadwal pelatihan dipunetang adhedhasar",
  },
  "(Hari Minggu libur). Tanggal mulai:": {
    zh: "（周日休息）。开始日期：",
    jv: "(Dinten Minggu libur). Tanggal wiwit:",
  },
  ", perkiraan selesai:": {
    zh: "，预计结束：",
    jv: ", perkiraan rampung:",
  },
  ". Apabila terdapat izin sakit/izin 1 hari penuh, tanggal selesai per agent dapat disesuaikan otomatis saat evaluasi.": {
    zh: "。若有病假或全天事假，评估时可自动调整每位坐席的结束日期。",
    jv: ". Yen ana izin sakit/izin sedina penuh, tanggal rampung saben agent bisa dipunatur otomatis nalika evaluasi.",
  },
  "Mengeluarkan...": { zh: "正在移出...", jv: "Saweg ngedalaken..." },
  "Tidak ada agent lulus/rekomendasi tandem yang menunggu alokasi saat ini. Gunakan": {
    zh: "目前暂无等待分配的合格/推荐搭档坐席。请使用",
    jv: "Dereng wonten agent lulus/rekomendasi tandem ingkang ngenteni alokasi samenika. Gunakake",
  },
  "untuk mengalokasikan agent aktif lainnya secara manual.": {
    zh: "手动分配其他在职坐席。",
    jv: "kangge ngalokasikake agent aktif liyane kanthi manual.",
  },
  "sudah tercatat pada": { zh: "已记录于", jv: "sampun kacathet ing" },
  "Apakah Anda yakin ingin menghapus tim": {
    zh: "您确定要删除团队",
    jv: "Apa panjenengan yakin arep mbusak tim",
  },
  "Apakah Anda yakin ingin menghapus": {
    zh: "您确定要删除",
    jv: "Apa panjenengan yakin arep mbusak",
  },
  "tim": { zh: "个团队", jv: "tim" },
  "yang dipilih secara bersamaan?": {
    zh: "（同时删除所有已选项目）？",
    jv: "ingkang kapilih sesarengan?",
  },
  "TL:": { zh: "团队长：", jv: "TL:" },
  "Perhatian:": { zh: "注意：", jv: "Kawigaten:" },
  "Memiliki": { zh: "拥有", jv: "Duwe" },
  "Personil Aktif": { zh: "名在职成员", jv: "Personil Aktif" },
  "ini akan sekaligus melepaskan penugasan": {
    zh: "操作将同时解除以下成员的分配：",
    jv: "punika badhe sekaligus ngeculake penugasan",
  },
  "agent yang sedang aktif.": {
    zh: "名当前在职坐席。",
    jv: "agent ingkang saweg aktif.",
  },
  "Tindakan ini permanen dan data tim yang dipilih akan dihapus dari sistem.": {
    zh: "此操作不可撤销，所选团队数据将从系统中删除。",
    jv: "Tindakan punika permanen lan data tim ingkang kapilih badhe dipunbusak saking sistem.",
  },
  "Perhatian: Tim Memiliki": { zh: "注意：该团队拥有", jv: "Kawigaten: Tim Duwe" },
  "Menghapus tim ini akan sekaligus melepaskan penugasan": {
    zh: "删除该团队将同时解除已分配的",
    jv: "Mbusek tim punika badhe sekaligus ngeculake penugasan",
  },
  "agent yang sedang terdaftar di tim ini.": {
    zh: "名该团队在册坐席的分配关系。",
    jv: "agent ingkang saweg kadhaftar ing tim punika.",
  },
  "Mode pilih aktif — centang agent yang ingin dipilih": {
    zh: "批量选择已启用 — 勾选需要选择的坐席",
    jv: "Mode pilih aktif — centhang agent ingkang arep kapilih",
  },
  "Mode pilih aktif — centang batch yang ingin dipilih": {
    zh: "批量选择已启用 — 勾选需要选择的批次",
    jv: "Mode pilih aktif — centhang batch ingkang arep kapilih",
  },
  "Mode pilih aktif — centang agent yang ingin dialokasikan": {
    zh: "批量选择已启用 — 勾选需要分配的坐席",
    jv: "Mode pilih aktif — centhang agent ingkang arep dipunalokasikaken",
  },
  "Mode pilih aktif — centang tim yang ingin dipilih": {
    zh: "批量选择已启用 — 勾选需要选择的团队",
    jv: "Mode pilih aktif — centhang tim ingkang arep kapilih",
  },
  " (Penuh)": { zh: " (已满)", jv: " (Kebak)" },
  " [Optimal]": { zh: " [满编]", jv: " [Optimal]" },
  "Kebutuhan headcount tim baru, rotasi berkala...": {
    zh: "新团队人力需求、定期轮岗等...",
    jv: "Kebutuhan headcount tim enggal, rotasi berkala...",
  },
  "Rotasi, mutasi non-operasional, penyesuaian tim...": {
    zh: "轮岗、非运营调动、团队调整等...",
    jv: "Rotasi, mutasi non-operasional, penyesuaian tim...",
  },
  "Keterangan alokasi tandem, arahan Team Leader, dll...": {
    zh: "搭档分配说明、团队长指导等...",
    jv: "Keterangan alokasi tandem, arahan Team Leader, lsp...",
  },
  "Shift, keterangan izin, dll...": {
    zh: "班次、请假说明等...",
    jv: "Shift, keterangan izin, lsp...",
  },
  "Keterangan penempatan...": { zh: "分配说明...", jv: "Keterangan penempatan..." },
  "Catatan ruang kelas, target kompetensi...": {
    zh: "教室安排、能力目标说明...",
    jv: "Cathetan ruang kelas, target kompetensi...",
  },
  "Catatan portofolio, shift kerja, dll...": {
    zh: "业务范围、班次等备注...",
    jv: "Cathetan portofolio, shift kerja, lsp...",
  },
  "Tugas tim, fokus portofolio, shift kerja...": {
    zh: "团队职责、业务重点、班次...",
    jv: "Tugas tim, fokus portofolio, shift kerja...",
  },
  "Ketik manual, contoh: RPD S1, PG S1&S2, DR 900+ atau Web CRM": {
    zh: "手动输入，如：RPD S1, PG S1&S2 或 Web CRM",
    jv: "Ketik manual, tuladhanipun: RPD S1, PG S1&S2, DR 900+ utawi Web CRM",
  },
  "Ketik manual, contoh: Supervisor Budi Santoso": {
    zh: "手动输入，如：Supervisor Budi Santoso",
    jv: "Ketik manual, tuladhanipun: Supervisor Budi Santoso",
  },
  "Contoh: BATCH-2026-004": { zh: "示例：BATCH-2026-004", jv: "Tuladhanipun: BATCH-2026-004" },
  "Contoh: Intake April Batch 4": { zh: "示例：Intake April Batch 4", jv: "Tuladhanipun: Intake April Batch 4" },
  "Contoh: Intake Maret Batch 1": { zh: "示例：Intake Maret Batch 1", jv: "Tuladhanipun: Intake Maret Batch 1" },
  "Contoh: Coach Rendra": { zh: "示例：Coach Rendra", jv: "Tuladhanipun: Coach Rendra" },
  "Contoh: 85.5": { zh: "示例：85.5", jv: "Tuladhanipun: 85.5" },
  "Contoh: Tim Inbound Alpha": { zh: "示例：Tim Inbound Alpha", jv: "Tuladhanipun: Tim Inbound Alpha" },
  "Contoh: ALPHA": { zh: "示例：ALPHA", jv: "Tuladhanipun: ALPHA" },
  "Contoh: Supervisor Budi": { zh: "示例：Supervisor Budi", jv: "Tuladhanipun: Supervisor Budi" },
  "Contoh: Lulus Batch 115, siap dialokasikan...": {
    zh: "示例：第115批结业，待分配...",
    jv: "Tuladhanipun: Lulus Batch 115, siap dipunalokasikaken...",
  },
  "Contoh: RPD, PG, DR": { zh: "示例：RPD, PG, DR", jv: "Tuladhanipun: RPD, PG, DR" },
  "Contoh: ECHO": { zh: "示例：ECHO", jv: "Tuladhanipun: ECHO" },

  // === Dashboard KPI Cards, Charts, Attendance Options & Training Aspects ===
  "Agent sedang pelatihan": { zh: "培训中的坐席", jv: "Agent saweg pelatihan" },
  "Operasional Aktif": { zh: "在岗运营团队", jv: "Operasional Aktif" },
  "Agent bertugas aktif": { zh: "在岗工作坐席", jv: "Agent tugas aktif" },
  "Menunggu Tandem": { zh: "等待搭档分配", jv: "Ngenteni Tandem" },
  "Lulus, siap penugasan": { zh: "已合格，待分配", jv: "Lulus, siap penugasan" },
  "Target Headcount": { zh: "目标编制", jv: "Target Headcount" },
  "Kebutuhan tim aktif": { zh: "活跃团队总需求", jv: "Kebutuhan tim aktif" },
  "Kekurangan Manpower": { zh: "人力缺口", jv: "Kurange Manpower" },
  "Selisih minus HC": { zh: "人力缺口差额", jv: "Selisih minus HC" },
  "Hadir Hari Ini": { zh: "今日出勤", jv: "Rawuh Dinten Punika" },
  "Status hadir + terlambat": { zh: "出勤 + 迟到人数", jv: "Status rawuh + kasep" },
  "Libur Rutin (Off Day)": { zh: "常规休息 (Off Day)", jv: "Libur Rutin (Off Day)" },
  "Hari Libur Nasional": { zh: "法定节假日", jv: "Dinten Libur Nasional" },
  "Coachability": { zh: "可指导性 (Coachability)", jv: "Coachability" },
  "Inisiatif": { zh: "主动性", jv: "Inisiatif" },
  "Teamwork": { zh: "团队合作", jv: "Kerja Tim" },
  "Etika": { zh: "职业道德", jv: "Etika" },
  "Tanggung Jawab": { zh: "责任感", jv: "Tanggung Jawab" },
  "Pemahaman SOP": { zh: "SOP 理解度", jv: "Pangertosan SOP" },
  "Ketelitian": { zh: "细致度", jv: "Ketelitian" },
  "Manajemen Waktu": { zh: "时间管理", jv: "Manajemen Wektu" },
  "Problem Solving": { zh: "解决问题能力", jv: "Problem Solving" },
  "Negosiasi": { zh: "谈判能力", jv: "Negosiasi" },
  "Komunikasi": { zh: "沟通能力", jv: "Komunikasi" },
  "Komputerisasi Dasar": { zh: "基础电脑操作", jv: "Komputerisasi Dasar" },

  // === Penilaian Trainer, Team Leader & Absensi ===
  "Penilaian Trainer": { zh: "讲师评估", jv: "Penilaian Trainer" },
  "Penilaian Team Leader": { zh: "团队长评估", jv: "Penilaian Team Leader" },
  "Penilaian Absensi": { zh: "考勤评估", jv: "Penilaian Absensi" },
  "Penilaian Trainer mencakup aspek Komunikasi (6 kriteria) dan Komputerisasi Dasar (2 kriteria) yang dapat diedit manual beserta waktu penilaiannya.": {
    zh: "讲师评估涵盖沟通能力（6项标准）与基础电脑操作（2项标准），支持手动编辑评分及评估时间。",
    jv: "Penilaian Trainer nyakup aspek Komunikasi (6 kriteria) lan Komputerisasi Dasar (2 kriteria) ingkang saged dipunsunting kanthi manual saha wekdal penilaianipun.",
  },
  "Penilaian Team Leader mencakup Attitude, Tugas & Tanggung Jawab, Product Knowledge, Menangani Kendala, SOP & Compliance, dan Sikap Inisiatif yang dapat diedit manual.": {
    zh: "团队长评估涵盖工作态度、职责担当、产品知识、问题处理、SOP与合规及主动性，支持手动编辑评分及评估时间。",
    jv: "Penilaian Team Leader nyakup Attitude, Tugas & Tanggung Jawab, Product Knowledge, Nangani Kendala, SOP & Compliance, lan Sikap Inisiatif ingkang saged dipunsunting kanthi manual.",
  },
  "Data kehadiran diambil otomatis dari": {
    zh: "考勤数据自动读取自",
    jv: "Data kehadiran dipunpundhut otomatis saking",
  },
  "serta dapat diedit manual beserta waktu penilaiannya.": {
    zh: "并支持手动调整评分及评估时间。",
    jv: "saha saged dipunsunting kanthi manual dalah wekdal penilaianipun.",
  },
  "Total Agent": { zh: "坐席总数", jv: "Total Agent" },
  "Sudah Dinilai Trainer": { zh: "已完成讲师评估", jv: "Sampun Dipunbiji Trainer" },
  "Sudah Dinilai TL": { zh: "已完成团队长评估", jv: "Sampun Dipunbiji TL" },
  "Rata-rata Komunikasi": { zh: "沟通平均分", jv: "Rata-rata Komunikasi" },
  "Rata-rata Komputerisasi Dasar": { zh: "电脑操作平均分", jv: "Rata-rata Komputerisasi Dasar" },
  "Rata-rata Penilaian TL": { zh: "团队长评估均分", jv: "Rata-rata Penilaian TL" },
  "Memiliki Nilai Absensi": { zh: "已有考勤评分", jv: "Gadhah Biji Absensi" },
  "Rata-rata Nilai Absensi": { zh: "考勤平均分", jv: "Rata-rata Biji Absensi" },
  "Cari nama agent, Employee ID, batch, atau trainer...": {
    zh: "搜索坐席姓名、工号、批次或讲师...",
    jv: "Pados nami agent, Employee ID, batch, utawi trainer...",
  },
  "Cari nama agent, Employee ID, tim, atau Team Leader...": {
    zh: "搜索坐席姓名、工号、团队或团队长...",
    jv: "Pados nami agent, Employee ID, tim, utawi Team Leader...",
  },
  "Cari nama agent, Employee ID, atau tim...": {
    zh: "搜索坐席姓名、工号或团队...",
    jv: "Pados nami agent, Employee ID, utawi tim...",
  },
  "Komunikasi (6 Aspek)": { zh: "沟通能力（6项）", jv: "Komunikasi (6 Aspek)" },
  "Komputerisasi Dasar (2 Aspek)": { zh: "基础电脑操作（2项）", jv: "Komputerisasi Dasar (2 Aspek)" },
  "Rata-rata Trainer": { zh: "讲师评估均分", jv: "Rata-rata Trainer" },
  "Penilai & Waktu Penilaian": { zh: "评估人及评估时间", jv: "Penilai & Wekdal Penilaian" },
  "Tim & Team Leader": { zh: "团队与团队长", jv: "Tim & Team Leader" },
  "Aspek Dinilai": { zh: "已评项目", jv: "Aspek Dipunbiji" },
  "Rata-rata TL": { zh: "团队长均分", jv: "Rata-rata TL" },
  "Nilai Akhir Absensi": { zh: "最终考勤评分", jv: "Biji Pungkasan Absensi" },
  "Semua Periode": { zh: "全部时间段", jv: "Sedaya Periode" },
  "Edit Nilai": { zh: "编辑评分", jv: "Sunting Biji" },
  "Manual": { zh: "手动", jv: "Manual" },
  "Otomatis": { zh: "自动", jv: "Otomatis" },
  "Memuat data penilaian trainer...": {
    zh: "正在加载讲师评估数据...",
    jv: "Saweg ngemot data penilaian trainer...",
  },
  "Memuat data penilaian Team Leader...": {
    zh: "正在加载团队长评估数据...",
    jv: "Saweg ngemot data penilaian Team Leader...",
  },
  "Memuat data penilaian absensi...": {
    zh: "正在加载考勤评估数据...",
    jv: "Saweg ngemot data penilaian absensi...",
  },
  "1. Komunikasi": { zh: "1. 沟通能力", jv: "1. Komunikasi" },
  "2. Komputerisasi Dasar": { zh: "2. 基础电脑操作", jv: "2. Komputerisasi Dasar" },
  "Opening hingga Closing": { zh: "开场白至结束语", jv: "Opening ngantos Closing" },
  "Solusi": { zh: "解决方案能力", jv: "Solusi" },
  "Intonasi": { zh: "语调", jv: "Intonasi" },
  "Artikulasi": { zh: "吐字清晰度", jv: "Artikulasi" },
  "Kecepatan Berbicara": { zh: "语速控制", jv: "Kecepatan Wicanten" },
  "Penggunaan Tools Penagihan (Excel/Spreadsheet, WhatsApp, Email, dan Telepon)": {
    zh: "催收工具使用（Excel/电子表格、WhatsApp、邮件及电话）",
    jv: "Pangginan Tools Penagihan (Excel/Spreadsheet, WhatsApp, Email, lan Telepon)",
  },
  "Menjelaskan Informasi pada Sistem": {
    zh: "系统信息说明与讲解",
    jv: "Njelasaken Informasi wonten Sistem",
  },
  "Tugas & Tanggung Jawab": { zh: "职责与担当", jv: "Tugas & Tanggung Jawab" },
  "Product Knowledge": { zh: "产品知识", jv: "Product Knowledge" },
  "Menangani Kendala": { zh: "问题处理能力", jv: "Nangani Kendala" },
  "SOP dan Compliance": { zh: "SOP 与合规性", jv: "SOP lan Compliance" },
  "Sikap Inisiatif": { zh: "主动积极性", jv: "Sikap Inisiatif" },
  "Edit Penilaian Trainer": { zh: "编辑讲师评估", jv: "Sunting Penilaian Trainer" },
  "Edit Penilaian Team Leader": { zh: "编辑团队长评估", jv: "Sunting Penilaian Team Leader" },
  "Edit Penilaian Absensi": { zh: "编辑考勤评估", jv: "Sunting Penilaian Absensi" },
  "Nama Trainer (Penilai)": { zh: "讲师姓名（评估人）", jv: "Nami Trainer (Penilai)" },
  "Nama Team Leader (Penilai)": { zh: "团队长姓名（评估人）", jv: "Nami Team Leader (Penilai)" },
  "Nama Penilai": { zh: "评估人姓名", jv: "Nami Penilai" },
  "Waktu Penilaian": { zh: "评估时间", jv: "Wekdal Penilaian" },
  "1. Penilaian Komunikasi (Skala 0 - 100)": {
    zh: "1. 沟通能力评分（0 - 100分）",
    jv: "1. Penilaian Komunikasi (Skala 0 - 100)",
  },
  "2. Penilaian Komputerisasi Dasar (Skala 0 - 100)": {
    zh: "2. 基础电脑操作评分（0 - 100分）",
    jv: "2. Penilaian Komputerisasi Dasar (Skala 0 - 100)",
  },
  "Aspek Penilaian Team Leader (Skala 0 - 100)": {
    zh: "团队长评估项目（0 - 100分）",
    jv: "Aspek Penilaian Team Leader (Skala 0 - 100)",
  },
  "Rincian Penilaian Team Leader": { zh: "团队长评估详情", jv: "Rincian Penilaian Team Leader" },
  "Rekap Otomatis Presensi Harian": {
    zh: "每日考勤自动汇总",
    jv: "Rekap Otomatis Presensi Saben Dinten",
  },
  "Nilai Absensi Manual (0 - 100)": {
    zh: "手动考勤评分（0 - 100分）",
    jv: "Biji Absensi Manual (0 - 100)",
  },
  "Gunakan Nilai Otomatis": { zh: "使用自动计算分", jv: "Ginakaken Biji Otomatis" },
  "Kosongkan untuk memakai nilai otomatis": {
    zh: "留空则使用自动计算分",
    jv: "Kosongaken kangge ngginakaken biji otomatis",
  },
  "Gagal menyimpan penilaian.": { zh: "保存评估失败。", jv: "Gagal nyimpen penilaian." },
  "Nama lengkap trainer...": { zh: "讲师全名...", jv: "Nami lengkap trainer..." },
  "Nama Team Leader...": { zh: "团队长姓名...", jv: "Nami Team Leader..." },
  "Nama penilai...": { zh: "评估人姓名...", jv: "Nami penilai..." },
  "Catatan evaluasi trainer...": { zh: "讲师评估备注...", jv: "Cathetan evaluasi trainer..." },
  "Catatan evaluasi Team Leader...": { zh: "团队长评估备注...", jv: "Cathetan evaluasi Team Leader..." },
  "Catatan penyesuaian nilai absensi...": {
    zh: "考勤评分调整说明...",
    jv: "Cathetan panyesuaian biji absensi...",
  },
  "Hapus Penilaian": { zh: "删除评估", jv: "Busak Penilaian" },
  "Hapus Penilaian Trainer": { zh: "删除讲师评估", jv: "Busak Penilaian Trainer" },
  "Hapus Penilaian Team Leader": { zh: "删除团队长评估", jv: "Busak Penilaian Team Leader" },
  "Hapus Penilaian Absensi": { zh: "删除考勤评估", jv: "Busak Penilaian Absensi" },
  "Apakah Anda yakin ingin menghapus data penilaian untuk agent ini?": {
    zh: "您确定要删除该坐席的评估数据吗？",
    jv: "Apa panjenengan yakin badhe mbusak data penilaian kangge agent punika?",
  },
  "Data skor, nama penilai, waktu penilaian, dan catatan evaluasi akan dihapus. Data master agent tetap aman.": {
    zh: "评分、评估人、评估时间及备注将被清除，坐席主数据保持不变。",
    jv: "Data biji, nami penilai, wekdal penilaian, lan cathetan evaluasi badhe dipunbusak. Data master agent tetep aman.",
  },
  "Gagal menghapus penilaian.": { zh: "删除评估失败。", jv: "Gagal mbusak penilaian." },
  "Belum ada data penilaian untuk dihapus": {
    zh: "暂无可删除的评估数据",
    jv: "Dereng wonten data penilaian ingkang saged dipunbusak",
  },
  "Mode pilih aktif — centang agent yang ingin dihapus penilaiannya": {
    zh: "批量选择已启用 — 勾选需要删除评估的坐席",
    jv: "Mode pilih aktif — centhang agent ingkang badhe dipunbusak penilaianipun",
  },
  "Hapus juga riwayat Presensi Harian agent terpilih": {
    zh: "同时删除所选坐席的每日考勤记录",
    jv: "Busak ugi riwayat Presensi Saben Dinten agent ingkang kapilih",
  },
  "Pulihkan Agent": { zh: "恢复已移除坐席", jv: "Wangsulaken Agent" },
  "Data penilaian dan baris agent akan dihapus dari menu ini. Data di Master Data Agent tetap aman.": {
    zh: "评估数据及该坐席行将从此菜单移除，坐席主数据保持不变。",
    jv: "Data penilaian saha baris agent badhe dipunbusak saking menu punika. Data ing Master Data Agent tetep aman.",
  },
  "Cukup": { zh: "中等", jv: "Cekap" },
  "Baik": { zh: "良好", jv: "Sae" },
  "1. Penilaian Komunikasi (Kurang / Cukup / Baik)": {
    zh: "1. 沟通能力评估（差 / 中等 / 良好）",
    jv: "1. Penilaian Komunikasi (Kirang / Cekap / Sae)",
  },
  "2. Penilaian Komputerisasi Dasar (Kurang / Cukup / Baik)": {
    zh: "2. 基础电脑操作评估（差 / 中等 / 良好）",
    jv: "2. Penilaian Komputerisasi Dasar (Kirang / Cekap / Sae)",
  },
  "Aspek Penilaian Team Leader (Kurang / Cukup / Baik)": {
    zh: "团队长评估项目（差 / 中等 / 良好）",
    jv: "Aspek Penilaian Team Leader (Kirang / Cekap / Sae)",
  },
  "Nilai Absensi Manual (Kurang / Cukup / Baik)": {
    zh: "手动考勤评估（差 / 中等 / 良好）",
    jv: "Biji Absensi Manual (Kirang / Cekap / Sae)",
  },
  "Predikat:": { zh: "评级：", jv: "Predikat:" },
  "Predikat": { zh: "评级", jv: "Predikat" },

  // === Kelulusan / Graduation ===
  "Data Kelulusan Agent": { zh: "坐席结业数据", jv: "Data Kelulusan Agent" },
  "Informasi tanggal selesai pelatihan (end date), tanggal kelulusan, serta penempatan tim dan Team Leader penanggung jawab.": {
    zh: "展示培训结束日期、结业评估日期以及坐席分配的运营团队与负责团队长。",
    jv: "Informasi tanggal rampung pelatihan (end date), tanggal kelulusan, saha penempatan tim lan Team Leader ingkang tanggel jawab.",
  },
  "Total Agent Lulus": { zh: "结业坐席总数", jv: "Total Agent Lulus" },
  "Sudah Ditempatkan di Tim": { zh: "已分配团队", jv: "Sampun Dipunpapanaken ing Tim" },
  "Belum Ditempatkan di Tim": { zh: "暂未分配团队", jv: "Dereng Dipunpapanaken ing Tim" },
  "Lulus & Tandem": { zh: "合格与搭档", jv: "Lulus & Tandem" },
  "Semua Riwayat Pelatihan": { zh: "全部培训记录", jv: "Sedaya Riwayat Pelatihan" },
  "Cari nama agent, Employee ID, batch, tim, atau Team Leader...": {
    zh: "搜索坐席姓名、工号、批次、团队或团队长...",
    jv: "Pados nami agent, Employee ID, batch, tim, utawi Team Leader...",
  },
  "Tanggal Selesai (End Date)": { zh: "培训结束日期", jv: "Tanggal Rampung (End Date)" },
  "Tanggal Kelulusan": { zh: "结业日期", jv: "Tanggal Kelulusan" },
  "Tim Penempatan & Team Leader": { zh: "分配团队与团队长", jv: "Tim Penempatan & Team Leader" },
  "Memuat data kelulusan agent...": {
    zh: "正在加载坐席结业数据...",
    jv: "Saweg ngemot data kelulusan agent...",
  },
  "Belum ada data kelulusan agent yang sesuai.": {
    zh: "暂无符合条件的坐席结业数据。",
    jv: "Dereng wonten data kelulusan agent ingkang cocog.",
  },
  "Belum ditempatkan": { zh: "暂未分配", jv: "Dereng dipunpapanaken" },
  "Eval:": { zh: "评估：", jv: "Eval:" },
  "Kosongkan untuk -": { zh: "留空则显示 -", jv: "Kosongaken kangge -" },
  "Edit Catatan": { zh: "编辑备注", jv: "Ubah Cathetan" },
  "Edit Periode": { zh: "编辑周期", jv: "Ubah Periode" },
  "Kosongkan jika masih aktif": { zh: "若仍在职请留空", jv: "Kosongaken menawi taksih aktif" },
  "Sudah Dialokasi": { zh: "已分配坐席", jv: "Sampun Dipunalokasi" },
  "Rencana Alokasi": { zh: "计划分配", jv: "Rencana Alokasi" },
  "Catatan / Alasan": { zh: "备注 / 原因", jv: "Cathetan / Alasan" },
  "Alasan masuk Free Agent...": { zh: "进入自由坐席的原因...", jv: "Alasan mlebet Free Agent..." },
  "Sudah Lulus Training • Tidak Perlu Dinilai": {
    zh: "已结业 • 无需评估",
    jv: "Sampun Lulus Training • Mboten Perlu Dipunbiji",
  },
  "Tidak Perlu Dinilai": { zh: "无需评估", jv: "Mboten Perlu Dipunbiji" },
  "Dalam Tandem": { zh: "搭档阶段中", jv: "Saweg Tahap Tandem" },
  "Agent sedang tahap tandem": { zh: "坐席正在搭档阶段", jv: "Agent saweg tahap tandem" },
  "Training & tandem (Master Data)": {
    zh: "培训与搭档中（主数据）",
    jv: "Training & tandem (Master Data)",
  },
  "Total Agent yang Dialokasikan": {
    zh: "已分配坐席总数",
    jv: "Total Agent ingkang Dipunalokasi",
  },
  "Pengingat Kelulusan & Sisa 1 Hari Training": {
    zh: "结业日期与剩余1天培训提醒",
    jv: "Pangeling Kelulusan & Sisa 1 Dinten Training",
  },
  "Agent berikut memasuki H-1 selesai training atau hari ini adalah tanggal kelulusannya.": {
    zh: "以下坐席距培训结束仅剩1天或今日为结业日期。",
    jv: "Agent ing ngandhap punika mlebet H-1 rampung training utawi dinten punika tanggal kelulusanipun.",
  },
  "Lihat Notifikasi →": { zh: "查看通知 →", jv: "Pirsani Notifikasi →" },
  "Hari Kelulusan": { zh: "结业日", jv: "Dinten Kelulusan" },
  "Sisa 1 Hari (H-1)": { zh: "剩余1天 (H-1)", jv: "Sisa 1 Dinten (H-1)" },
  "Informasi Aset": { zh: "资产信息", jv: "Informasi Aset" },
  "Pantau ketersediaan stok aset dan daftar agent yang masih tandem (sudah maupun belum memiliki aset).": {
    zh: "监控资产库存可用数量以及仍在搭档阶段的坐席（已配备和未配备资产）名单。",
    jv: "Pantau kasedhiyan stok aset lan daftar agent ingkang taksih tandem (sampun utawi dereng gadhah aset).",
  },
  "Tambah Jenis Aset": { zh: "新增资产类型", jv: "Tambah Jinis Aset" },
  "Total Stok Aset": { zh: "资产总库存", jv: "Total Stok Aset" },
  "Total Stok & Ketersediaan Aset": {
    zh: "资产总库存与可用数量",
    jv: "Total Stok & Kasedhiyan Aset",
  },
  "Stok & Ketersediaan": { zh: "库存与可用数量", jv: "Stok & Kasedhiyan" },
  "Edit Manual Stok & Ketersediaan": {
    zh: "手动编辑库存与可用数量",
    jv: "Edit Manual Stok & Kasedhiyan",
  },
  "Jenis Aset": { zh: "资产类型", jv: "Jinis Aset" },
  "Jumlah Ketersediaan Aset": { zh: "可用资产数量", jv: "Jumlah Kasedhiyan Aset" },
  "unit sedang digunakan": { zh: "台使用中", jv: "unit saweg dipunagem" },
  "Sudah Memiliki Aset": { zh: "已配备资产", jv: "Sampun Gadhah Aset" },
  "Belum Memiliki Aset": { zh: "未配备资产", jv: "Dereng Gadhah Aset" },
  "Perlu alokasi aset": { zh: "待分配资产", jv: "Perlu alokasi aset" },
  "Ketersediaan Stok Aset": { zh: "资产库存可用情况", jv: "Kasedhiyan Stok Aset" },
  "Kode & Nama Aset": { zh: "资产编号与名称", jv: "Kode & Nami Aset" },
  "Kategori": { zh: "类别", jv: "Kategori" },
  "Total Stok": { zh: "总库存", jv: "Total Stok" },
  "Digunakan Agent": { zh: "坐席使用中", jv: "Dipunagem Agent" },
  "Jumlah Tersedia": { zh: "可用数量", jv: "Jumlah Kasedhiya" },
  "Tersedia": { zh: "可用", jv: "Kasedhiya" },
  "Semua Status Kepemilikan": { zh: "全部配备状态", jv: "Sedaya Status Kapemilikan" },
  "Semua Jenis Aset": { zh: "全部资产类型", jv: "Sedaya Jinis Aset" },
  "Status Agent": { zh: "坐席状态", jv: "Status Agent" },
  "Status Kepemilikan Aset": { zh: "资产配备状态", jv: "Status Kapemilikan Aset" },
  "Daftar Aset Dimiliki": { zh: "已配备资产清单", jv: "Daftar Aset ingkang Dipungadhahi" },
  "Sudah Memiliki": { zh: "已配备", jv: "Sampun Gadhah" },
  "Belum Memiliki": { zh: "未配备", jv: "Dereng Gadhah" },
  "Kelola Aset": { zh: "管理资产", jv: "Kelola Aset" },
  "Kelola Aset Agent": { zh: "管理坐席资产", jv: "Kelola Aset Agent" },
  "Edit Jenis Aset": { zh: "编辑资产类型", jv: "Edit Jinis Aset" },
  "Kode Aset": { zh: "资产编号", jv: "Kode Aset" },
  "Nama Aset": { zh: "资产名称", jv: "Nami Aset" },
  "Sisa Stok": { zh: "剩余库存", jv: "Sisa Stok" },
  "No. Seri / Kode Unit": { zh: "序列号 / 设备编号", jv: "No. Seri / Kode Unit" },
  "Tanggal Terima": { zh: "领用日期", jv: "Tanggal Tampi" },
};

export function translateDynamicPattern(
  text: string,
  locale: AppLocale
): string | null {
  if (locale === "id") return null;

  let m: RegExpMatchArray | null;

  if ((m = text.match(/^Semua notifikasi \((\d+)\) →$/))) {
    return locale === "zh"
      ? `查看全部通知 (${m[1]}) →`
      : `Sedaya notifikasi (${m[1]}) →`;
  }
  if ((m = text.match(/^Over \(\+(\d+)\)$/))) {
    return locale === "zh" ? `超编 (+${m[1]})` : `Langkung (+${m[1]})`;
  }
  if ((m = text.match(/^Sisa pool:\s*(.+)$/i))) {
    return locale === "zh"
      ? `剩余待分配：${m[1]}`
      : `Sisa pool: ${m[1]}`;
  }
  if ((m = text.match(/^Pilih Semua \((\d+)\)$/))) {
    return locale === "zh" ? `全选 (${m[1]})` : `Pilih Sedaya (${m[1]})`;
  }
  if ((m = text.match(/^Hapus Terpilih \((\d+)\)$/))) {
    return locale === "zh"
      ? `删除所选 (${m[1]})`
      : `Busak Ingkang Kapilih (${m[1]})`;
  }
  if ((m = text.match(/^Keluarkan \((\d+)\)$/))) {
    return locale === "zh" ? `移出 (${m[1]})` : `Wedalaken (${m[1]})`;
  }
  if ((m = text.match(/^Alokasikan Terpilih \((\d+)\)$/))) {
    return locale === "zh"
      ? `分配所选 (${m[1]})`
      : `Alokasikake Ingkang Kapilih (${m[1]})`;
  }
  if ((m = text.match(/^Daftar Peserta Agent \((\d+)\)$/))) {
    return locale === "zh"
      ? `参训坐席名单 (${m[1]})`
      : `Daftar Peserta Agent (${m[1]})`;
  }
  if ((m = text.match(/^Daftar Personil Tim Aktif \((\d+)\)$/))) {
    return locale === "zh"
      ? `活跃团队成员名单 (${m[1]})`
      : `Daftar Personil Tim Aktif (${m[1]})`;
  }
  if ((m = text.match(/^Semua Master Data Agent \((\d+)\)$/))) {
    return locale === "zh"
      ? `全部主数据坐席 (${m[1]})`
      : `Sedaya Master Data Agent (${m[1]})`;
  }
  if ((m = text.match(/^Terjadwal \/ Tercatat \((\d+)\)$/))) {
    return locale === "zh"
      ? `已排班 / 已记录 (${m[1]})`
      : `Kajadwal / Kacathet (${m[1]})`;
  }
  if ((m = text.match(/^Simpan Presensi \((\d+)\)$/))) {
    return locale === "zh"
      ? `保存考勤 (${m[1]})`
      : `Simpen Presensi (${m[1]})`;
  }
  if ((m = text.match(/^Tambahkan \((\d+) Agent\)$/))) {
    return locale === "zh"
      ? `添加 (${m[1]} 名坐席)`
      : `Tambahake (${m[1]} Agent)`;
  }
  if ((m = text.match(/^Konfirmasi Alokasi \((\d+) Agent\)$/))) {
    return locale === "zh"
      ? `确认分配 (${m[1]} 名坐席)`
      : `Konfirmasi Alokasi (${m[1]} Agent)`;
  }
  if ((m = text.match(/^Konfirmasi Impor \((\d+) Agent\)$/))) {
    return locale === "zh"
      ? `确认导入 (${m[1]} 名坐席)`
      : `Konfirmasi Impor (${m[1]} Agent)`;
  }
  if ((m = text.match(/^Hitung (\d+) Hari$/))) {
    return locale === "zh"
      ? `按 ${m[1]} 天计算`
      : `Etang ${m[1]} Dinten`;
  }
  if ((m = text.match(/^(\d+) hari masuk$/i))) {
    return locale === "zh" ? `${m[1]} 个培训日` : `${m[1]} dinten mlebet`;
  }
  if ((m = text.match(/^(\d+) hari$/i))) {
    return locale === "zh" ? `${m[1]} 天` : `${m[1]} dinten`;
  }
  if ((m = text.match(/^Kurang (\d+) HC$/i))) {
    return locale === "zh" ? `缺口 ${m[1]} 人` : `Kurang ${m[1]} HC`;
  }
  if ((m = text.match(/^Butuh (\d+) Agent$/i))) {
    return locale === "zh" ? `需 ${m[1]} 名坐席` : `Mbetahaken ${m[1]} Agent`;
  }
  if ((m = text.match(/^Target:\s*(\d+)\s*agent$/i))) {
    return locale === "zh" ? `目标：${m[1]} 人` : `Target: ${m[1]} agent`;
  }
  if ((m = text.match(/^Pilih Agent \((\d+) dipilih\)$/))) {
    return locale === "zh"
      ? `选择坐席（已选 ${m[1]} 名）`
      : `Pilih Agent (${m[1]} kapilih)`;
  }
  if ((m = text.match(/^-- Pilih Agent \((\d+) tersedia\) --$/))) {
    return locale === "zh"
      ? `-- 选择坐席（${m[1]} 名可用）--`
      : `-- Pilih Agent (${m[1]} sumadya) --`;
  }
  if ((m = text.match(/^-- Pilih Tim Target \((\d+) tim tersedia\) --$/))) {
    return locale === "zh"
      ? `-- 选择目标团队（${m[1]} 个团队可用）--`
      : `-- Pilih Tim Target (${m[1]} tim sumadya) --`;
  }
  if ((m = text.match(/^Dari (\d+) agent bernilai$/))) {
    return locale === "zh"
      ? `来自 ${m[1]} 名已评分坐席`
      : `Saking ${m[1]} agent ingkang gadhah biji`;
  }
  if ((m = text.match(/^Edit manual data master agent \((.+)\)$/))) {
    return locale === "zh"
      ? `手动编辑坐席主数据 (${m[1]})`
      : `Sunting manual data master agent (${m[1]})`;
  }

  return null;
}
