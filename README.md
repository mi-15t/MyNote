# MyNote – modular project

## Run

1. Extract the ZIP while keeping the folder structure.
2. Open `index.html` in a modern browser.
3. Keep an internet connection available. The uploaded `Note.html` referred to `./libs/...` vendor files, but those files were not part of the upload. This package therefore loads pinned React 18.3.1, ReactDOM 18.3.1, HTM 3.1.1 and ExcelJS 4.4.0 bundles from jsDelivr.

If the browser blocks scripts opened from `file://`, serve the folder with a local static web server.

## Structure

- `index.html` – page shell, vendor dependencies and script loading order.
- `css/style.css` – all application styles.
- `js/core.js` – shared constants, helpers, local storage, default data and icon paths.
- `js/calendar.js` – recurring calendar event expansion.
- `js/excel.js` – XLSX parsing helpers.
- `js/app.js` – React UI, state, actions and import/export orchestration.
- `libs/` – vendor dependency notes; actual bundles are CDN-loaded because the original local libraries were not uploaded.
- `docs/` – architecture and change history.

Modules are classic scripts that intentionally share the global scope to reduce refactor risk. Do not add `type=module` without migrating to explicit imports/exports. Internal LocalStorage data structures are preserved. Calendar XLSX export uses separate date columns; import accepts both the new columns and legacy `date` / `repeatUntil` columns.

## Quản lý màu sự kiện trong Excel

Workbook xuất ra có thêm sheet `EventColor` với các cột:

- `id`: ID màu sự kiện, duy nhất và dương.
- `name`: tên hiển thị trong hộp chọn màu của sự kiện.
- `color`: tên màu trong bảng màu có sẵn của ứng dụng (`Red`, `Yellow`, `Blue`, `White`, `Green`, `Orange`, `Purple`, `Teal`, `Gray`).
- `order`: thứ tự hiển thị trong hộp chọn.

Sheet `Calendar` dùng cột `eventColorId` để tham chiếu đến `EventColor.id`; không còn xuất `bgColor` ở định dạng mới. Khi nhập workbook cũ chỉ có `bgColor`, ứng dụng tự ánh xạ sang màu tương ứng trong `EventColor` để giữ tương thích.
