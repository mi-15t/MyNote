/* =============================================================================
 * modules/i18n/i18n.service.js  —  EN / VI translations
 * Load order: 4th (needs config.js for LANGK).
 *
 * - t("key", arg0, arg1…) looks up I18N[key] = [English, Vietnamese]; "{0}", "{1}"
 *   are replaced by the arguments. Unknown keys return the key itself.
 * - MONTHS / WEEKDAYS / REPEAT_LABELS are Proxies that read the CURRENT language
 *   on every access, so a language switch re-renders correctly.
 * - To add a string: add one line to I18N, then use t("yourKey") in a view.
 * ========================================================================== */
let LANG = (() => {
  try {
    const v = JSON.parse(localStorage.getItem(LANGK));
    if (v === "vi" || v === "en") return v;
  } catch (e) {}
  return (navigator.language || "").toLowerCase().startsWith("vi") ? "vi" : "en";
})();
const setLang = (l) => {
  LANG = l;
  try {
    localStorage.setItem(LANGK, JSON.stringify(l));
  } catch (e) {}
};
// key: [English, Vietnamese]. {0},{1}… are arguments.
const I18N = {
  dashboard: ["Dashboard", "Bảng ghi chú"],
  calMonth: ["Calendar month", "Lịch tháng"],
  calYear: ["Calendar year", "Lịch năm"],
  labelSettings: ["Label settings", "Quản lý nhãn"],
  tabBoard: ["Board", "Ghi chú"],
  tabMonth: ["Month", "Tháng"],
  tabYear: ["Year", "Năm"],
  tabLabels: ["Labels", "Nhãn"],
  tabMenu: ["Menu", "Menu"],
  timeline: ["Timeline", "Dòng thời gian"],
  expandTl: ["Expand timeline", "Mở rộng"],
  collapseTl: ["Collapse timeline", "Thu gọn"],
  allDates: ["All dates", "Tất cả ngày"],
  labelsDrop: ["Labels · drop card to assign", "Nhãn · thả thẻ để gán"],
  assign: ["Assign", "Gán"],
  showNav: ["Show nav", "Hiện menu"],
  hideNav: ["Hide nav", "Ẩn menu"],
  searchPh: ["Search title, content or date…  (press / )", "Tìm tiêu đề, nội dung, ngày…"],
  clearSearch: ["Clear search", "Xóa tìm kiếm"],
  allStatus: ["All status", "Mọi trạng thái"],
  open: ["Open", "Đang mở"],
  done: ["Done", "Xong"],
  density: ["Card density", "Mật độ thẻ"],
  comfort: ["Comfort", "Thoáng"],
  compact: ["Compact", "Gọn"],
  toLight: ["Switch to light mode", "Chế độ sáng"],
  toDark: ["Switch to dark mode", "Chế độ tối"],
  undo: ["Undo", "Hoàn tác"],
  import: ["Import", "Nhập"],
  export: ["Export", "Xuất"],
  newNote: ["New note", "Ghi chú mới"],
  activeFilters: ["Active filters:", "Bộ lọc:"],
  clearAll: ["Clear all", "Xóa hết"],
  onb1: [
    "Drag cards to reorder · Drop on a label to recolor · Press",
    "Kéo thẻ để sắp xếp · Thả lên nhãn để đổi màu · Nhấn",
  ],
  onb2: [
    "to search · Toggle theme with the moon/sun button",
    "để tìm kiếm · Đổi giao diện bằng nút mặt trăng/mặt trời",
  ],
  gotIt: ["Got it", "Đã hiểu"],
  results: ["{0} result(s)", "{0} kết quả"],
  allNotes: ["All notes", "Tất cả ghi chú"],
  showAll: ["Show all notes", "Hiện tất cả"],
  filterDone: ["Filter completed", "Lọc đã xong"],
  filterOpen: ["Filter open notes", "Lọc đang mở"],
  totalNotes: ["Total notes", "Tổng số"],
  completed: ["Completed", "Hoàn thành"],
  progress: ["Progress", "Tiến độ"],
  noMatch: ["No notes match your filters", "Không có ghi chú phù hợp"],
  noNotes: ["No notes yet", "Chưa có ghi chú"],
  tryClear: ["Try clearing filters or adjusting the search.", "Hãy xóa bộ lọc hoặc đổi từ khóa."],
  createFirst: [
    "Create your first note or import an existing .xlsx workbook to get started.",
    "Tạo ghi chú đầu tiên hoặc nhập tệp .xlsx có sẵn.",
  ],
  clearFilters: ["Clear filters", "Xóa bộ lọc"],
  createToday: ["Create note today", "Tạo ghi chú hôm nay"],
  importData: ["Import data", "Nhập dữ liệu"],
  today: ["Today", "Hôm nay"],
  addToDay: ["Add to this day", "Thêm vào ngày này"],
  toggleDone: ["Toggle done", "Đánh dấu xong"],
  untitled: ["Untitled", "Chưa đặt tên"],
  duplicate: ["Duplicate", "Nhân bản"],
  edit: ["Edit", "Sửa"],
  delete: ["Delete", "Xóa"],
  copySfx: ["(copy)", "(bản sao)"],
  labelHelp: [
    "Rename labels, choose a color, add new ones, or delete (notes move to the label you pick).",
    "Đổi tên, chọn màu, thêm hoặc xóa nhãn (ghi chú sẽ chuyển sang nhãn bạn chọn).",
  ],
  thPreview: ["Preview", "Xem trước"],
  thName: ["Name", "Tên"],
  thColor: ["Color", "Màu"],
  thOnDelete: ["Notes → on delete", "Ghi chú → khi xóa"],
  default: ["Default", "Mặc định"],
  addLabel: ["Add label", "Thêm nhãn"],
  newLabel: ["New label", "Nhãn mới"],
  c_Red: ["Red", "Đỏ"],
  c_Yellow: ["Yellow", "Vàng"],
  c_Blue: ["Blue", "Xanh dương"],
  c_White: ["White", "Trắng"],
  c_Green: ["Green", "Xanh lá"],
  c_Orange: ["Orange", "Cam"],
  c_Purple: ["Purple", "Tím"],
  c_Teal: ["Teal", "Xanh ngọc"],
  c_Gray: ["Gray", "Xám"],
  editNote: ["Edit note", "Sửa ghi chú"],
  title: ["Title", "Tiêu đề"],
  content: ["Content", "Nội dung"],
  date: ["Date", "Ngày"],
  label: ["Label", "Nhãn"],
  editEv: ["Edit calendar event #{0}", "Sửa sự kiện #{0}"],
  newEv: ["New calendar event", "Sự kiện mới"],
  startDate: ["Start date", "Ngày bắt đầu"],
  bgColor: ["Background color", "Màu nền"],
  repeat: ["Repeat", "Lặp lại"],
  repeatUntil: ["Repeat until (optional)", "Lặp đến (tùy chọn)"],
  preview: ["Preview", "Xem trước"],
  saveEvent: ["Save event", "Lưu sự kiện"],
  cancel: ["Cancel", "Hủy"],
  ok: ["OK", "Đồng ý"],
  event: ["Event", "Sự kiện"],
  note: ["Note", "Ghi chú"],
  addEvent: ["Add event", "Thêm sự kiện"],
  addNote: ["Add note", "Thêm ghi chú"],
  dayEvents: ["Calendar events ({0})", "Sự kiện ({0})"],
  dayNotes: ["Notes ({0})", "Ghi chú ({0})"],
  noEvents: ["No calendar events on this day.", "Ngày này chưa có sự kiện."],
  noNotesDay: ["No notes on this day.", "Ngày này chưa có ghi chú."],
  openDayDash: ["Open day in Dashboard", "Mở ngày trong Bảng ghi chú"],
  close: ["Close", "Đóng"],
  selMonth: ["Select month", "Chọn tháng"],
  selYear: ["Select year", "Chọn năm"],
  thisYear: ["This year", "Năm nay"],
  calYearTitle: ["Calendar · {0}", "Lịch · {0}"],
  openMonth: ["Open month view", "Mở lịch tháng"],
  openDay: ["Open day details", "Xem chi tiết ngày"],
  nCalEv: ["{0} calendar event(s)", "{0} sự kiện"],
  yearHelp: [
    "Click a month name to open Calendar month. Click any date to inspect or add events and notes.",
    "Chạm tên tháng để mở lịch tháng. Chạm một ngày để xem hoặc thêm sự kiện, ghi chú.",
  ],
  dragMove: [" · Drag to move", " · Kéo để di chuyển"],
  more: ["+{0} more", "+{0} nữa"],
  rep_none: ["No repeat", "Không lặp"],
  rep_daily: ["Daily", "Hằng ngày"],
  rep_weekly: ["Weekly", "Hằng tuần"],
  rep_monthly: ["Monthly", "Hằng tháng"],
  rep_yearly: ["Yearly", "Hằng năm"],
  // toasts / dialogs
  undone: ["Undone", "Đã hoàn tác"],
  confirmDelNote: [
    "Delete this note? This action can be undone with Undo.",
    "Xóa ghi chú này? Bạn có thể hoàn tác.",
  ],
  noteDeleted: ["Note deleted", "Đã xóa ghi chú"],
  noteDup: ["Note duplicated", "Đã nhân bản ghi chú"],
  repMove: [
    "Repeating events cannot be moved to a single date",
    "Không thể chuyển sự kiện lặp sang một ngày",
  ],
  evMoved: ["Event moved to {0}", "Đã chuyển sự kiện sang {0}"],
  noteMoved: ["Moved note to {0}", "Đã chuyển ghi chú sang {0}"],
  evUpdated: ["Event updated", "Đã cập nhật sự kiện"],
  evAdded: ["Event added", "Đã thêm sự kiện"],
  evDeleted: ["Event deleted", "Đã xóa sự kiện"],
  libMissing: ["ExcelJS library is not loaded", "Chưa tải được thư viện ExcelJS"],
  exported: [
    "Exported {0} notes, {1} labels, {2} event colors, {3} calendar events",
    "Đã xuất {0} ghi chú, {1} nhãn, {2} màu sự kiện, {3} sự kiện",
  ],
  exportFailed: ["Export failed: ", "Xuất thất bại: "],
  importFailed: ["Import failed: ", "Nhập thất bại: "],
  tryAgain: ["please try again", "vui lòng thử lại"],
  badBook: ["invalid workbook", "tệp không hợp lệ"],
  needSheet: [
    "File must contain a Notes, Calendar, or EventColor sheet",
    "Tệp phải có sheet Notes, Calendar hoặc EventColor",
  ],
  noRows: ["No valid note rows", "Không có dòng ghi chú hợp lệ"],
  replaceAsk: ["Replace current data with the imported file?", "Thay dữ liệu hiện tại bằng tệp đã nhập?"],
  impNotes: ["• {0} notes, {1} labels", "• {0} ghi chú, {1} nhãn"],
  notesSame: ["• Notes: unchanged", "• Ghi chú: giữ nguyên"],
  impColors: ["• {0} event colors", "• {0} màu sự kiện"],
  colorsSame: ["• Event colors: unchanged", "• Màu sự kiện: giữ nguyên"],
  impCal: ["• {0} calendar events", "• {0} sự kiện lịch"],
  calSame: ["• Calendar: unchanged", "• Lịch: giữ nguyên"],
  imported: ["Imported ", "Đã nhập "],
  nNotes: ["{0} notes, ", "{0} ghi chú, "],
  nColors: ["{0} event colors, ", "{0} màu sự kiện, "],
  nEvents: ["{0} calendar events", "{0} sự kiện lịch"],
  delLabelUsed: [
    'Delete label "{0}" and reassign {1} note(s) to "{2}"?',
    'Xóa nhãn "{0}" và chuyển {1} ghi chú sang "{2}"?',
  ],
  delLabelUnused: ['Delete unused label "{0}"?', 'Xóa nhãn không dùng "{0}"?'],
  labelDeleted: ["Label deleted, {0} note(s) moved to {1}", "Đã xóa nhãn, {0} ghi chú chuyển sang {1}"],
};
const t = (k, ...a) => {
  const e = I18N[k];
  let s = e ? e[LANG === "vi" ? 1 : 0] : k;
  a.forEach((v, i) => (s = s.split("{" + i + "}").join(v)));
  return s;
};
// Language-aware arrays/maps (read live, so a language switch re-renders correctly)
const MONTHS_L = {
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
  vi: Array.from({ length: 12 }, (_, i) => "Tháng " + (i + 1)),
};
const WEEKDAYS_L = {
  en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  vi: ["CN", "T2", "T3", "T4", "T5", "T6", "T7"],
};
const MONTHS = new Proxy([], { get: (_, k) => MONTHS_L[LANG][k], has: (_, k) => k in MONTHS_L[LANG] });
const WEEKDAYS = new Proxy([], { get: (_, k) => WEEKDAYS_L[LANG][k], has: (_, k) => k in WEEKDAYS_L[LANG] });
const REPEAT_LABELS = new Proxy({}, { get: (_, k) => t("rep_" + String(k)) });
