/**
 * User-facing email wording (Vietnamese). This file holds content only, no logic.
 * Edit the text here, or edit cells A1 and A2 of the "EmailTemplate" sheet tab, which take priority once the tab exists.
 * Placeholders in BODY: {{name}} and {{summary}}.
 */
var EMAIL_CONTENT = {
  SUBJECT: 'Đã nhận đăng ký Khoá tu cho người Việt tại Nhật 2027',
  BODY: 'Kính chào {{name}},\n\n' +
    'Ban tổ chức đã nhận được đăng ký tham dự Khoá tu cho người Việt tại Nhật 2027 (1–3/5/2027, chùa Đại Ân, Saitama). ' +
    'Dưới đây là bản sao thông tin anh chị đã gửi:\n\n{{summary}}\n\n' +
    'Vì công tác hậu cần như bữa ăn phải chuẩn bị trước, nếu có thay đổi hoặc huỷ tham gia, xin anh chị liên lạc cho Ban chăm sóc trước ngày 18/4/2027. ' +
    'Anh chị có thể trả lời trực tiếp thư này hoặc gửi email đến sakuralotus-bcs@googlegroups.com.\n\n' +
    'Với tất cả thương mến,\nTăng thân Sakura Lotus',
  TITLE: 'ĐĂNG KÝ KHOÁ TU CHO NGƯỜI VIỆT TẠI NHẬT 2027',
  // Labels for the registration summary inside the email, keyed by field.
  LABELS: {
    email: 'Email',
    name: 'Họ tên',
    birthYear: 'Năm sinh',
    gender: 'Giới tính',
    companions: 'Người tham gia cùng',
    total: 'Tổng số người tham gia',
    phone: 'Số điện thoại',
    days: 'Thời gian tham gia',
    fee: 'Lệ phí mỗi người từ 18 tuổi',
    needSupport: 'Cần sự yểm trợ từ Tăng thân',
    nights: 'Ngủ lại qua đêm',
    travel: 'Phương tiện đến chùa',
    pickup: 'Cần đón tại ga JR Kodama',
    pickupDays: 'Ngày cần đón',
    allergy: 'Dị ứng thực phẩm',
    allergyDetail: 'Chi tiết dị ứng',
    photo: 'Đồng ý dùng hình ảnh',
    volunteer: 'Tham gia nhóm tình nguyện',
    volGroups: 'Nhóm tình nguyện',
    ack: 'Đã hiểu việc cần liên lạc trước ngày 18/4/2027'
  },
  YES: 'Có',
  YEN: 'yên'
};
