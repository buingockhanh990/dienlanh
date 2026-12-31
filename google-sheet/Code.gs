/**
 * Nhận yêu cầu từ form trên web, ghi vào Google Sheet và gửi email báo đơn mới.
 *
 * Cài đặt (làm một lần):
 * 1. Tạo Google Sheet mới, để chế độ riêng tư. Vào Tiện ích mở rộng > Apps Script.
 * 2. Xóa code có sẵn, dán toàn bộ file này vào rồi bấm Lưu.
 * 3. Triển khai > Tùy chọn triển khai mới > Ứng dụng web.
 *    Thực thi bằng: Tôi. Người có quyền truy cập: Bất kỳ ai.
 * 4. Cho phép quyền truy cập, chép link kết thúc bằng /exec.
 * 5. Dán link vào sheetUrl trong js/config.js.
 */
const HEADERS = ['Thời gian', 'Số điện thoại', 'Họ tên', 'Địa chỉ', 'Thiết bị', 'Tình trạng', 'Xuất hóa đơn', 'Đồng ý chuyển thông tin', 'Trạng thái'];

function doPost(event) {
  const data = event.parameter;
  const phone = clean(data.phone, 20);
  // Ô trap bị ẩn với khách, chỉ bot mới điền. Vẫn báo thành công để bot không thử lại.
  if (data.trap) {
    return reply(true); 
  }
  const isPhoneValid = /^0(3[2-9]|5[25689]|7[06-9]|8[1-9]|9\d)\d{7}$/.test(phone);
  if (!isPhoneValid || !clean(data.address, 200) || data.consent !== 'on') {
    return reply(false);
  }
  const order = [
    phone,
    clean(data.name, 100),
    clean(data.address, 200),
    clean(data.device, 30),
    clean(data.note, 1000),
    data.invoice === 'on' ? 'Có' : 'Không',
    'Có',
    'Mới',
  ];
  save(order);
  notify(order);
  return reply(true);
}

function clean(value, maxLength) {
  return String(value || '').trim().slice(0, maxLength);
}

function save(order) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(HEADERS);
      sheet.setFrozenRows(1);
    }
    // Dấu nháy đầu ô giữ số 0 của số điện thoại và chặn khách chèn công thức vào Sheet.
    sheet.appendRow([new Date(), ...order.map((value) => `'${value}`)]);
  } finally {
    lock.releaseLock();
  }
}

function notify(order) {
  const lines = order.map((value, index) => `${HEADERS[index + 1]}: ${value || 'chưa ghi'}`);
  // Đơn đã nằm trong Sheet, nên hết lượt gửi email cũng không được báo lỗi cho khách.
  try {
    MailApp.sendEmail(Session.getEffectiveUser().getEmail(), `Đơn mới: ${order[3]} - ${order[0]}`, lines.join('\n'));
  } catch (error) {
    console.error(error);
  }
}

function reply(ok) {
  return ContentService.createTextOutput(JSON.stringify({ ok })).setMimeType(ContentService.MimeType.JSON);
}
