// Thông tin liên hệ dùng chung cho mọi trang: chỉ cần sửa ở đây.
globalThis.SITE_CONFIG = {
  name: 'Điện lạnh 24/7',
  phone: '036******',
  // Để trống nếu Zalo dùng chung số điện thoại ở trên.
  zalo: '',
  // Giá khởi điểm hiện trên mọi trang dạng "Từ 150.000đ". Để trống thì hiện "Báo giá sau khi kiểm tra".
  prices: {
    'sua-dieu-hoa': '300.000đ',
    'sua-tu-lanh': '300.000đ',
    'sua-may-giat': '300.000đ',
    've-sinh-dieu-hoa': '300.000đ',
    'nap-gas-dieu-hoa': '300.000đ',
    // Điều hòa: từng việc hay gặp
    'dieu-hoa-bom-gas-moi': '450.000đ', // Bơm mới gas R32, R410A
    'dieu-hoa-chay-nuoc': '300.000đ', // Xử lý điều hòa chảy nước
    'dieu-hoa-keu-to': '300.000đ', // Xử lý điều hòa kêu to
    'dieu-hoa-co-mui-hoi': '300.000đ', // Khử mùi hôi dàn lạnh
    'dieu-hoa-thay-cam-bien': '300.000đ', // Thay cảm biến nhiệt độ
    'dieu-hoa-thay-tu': '350.000đ', // Thay tụ khởi động
    'dieu-hoa-sua-bo-mach': '450.000đ', // Sửa bo mạch
    'dieu-hoa-thay-quat': '550.000đ', // Thay mô tơ quạt
    'dieu-hoa-thay-may-nen': '1.800.000đ', // Thay máy nén (block)
    // Tủ lạnh: từng việc hay gặp
    'tu-lanh-ve-sinh': '300.000đ', // Kiểm tra, vệ sinh tủ lạnh
    'tu-lanh-chay-nuoc': '300.000đ', // Xử lý tủ lạnh chảy nước
    'tu-lanh-dong-tuyet': '300.000đ', // Xử lý tủ lạnh đóng tuyết
    'tu-lanh-bom-gas': '300.000đ', // Bơm gas tủ lạnh R134a, R600a
    'tu-lanh-thay-ro-le': '300.000đ', // Thay rơ le, cảm biến nhiệt
    'tu-lanh-thay-so': '300.000đ', // Thay sò nóng, sò lạnh
    'tu-lanh-thay-quat': '300.000đ', // Thay quạt dàn lạnh
    'tu-lanh-thay-gioang': '300.000đ', // Thay gioăng cửa
    'tu-lanh-thay-may-nen': '1.200.000đ', // Thay máy nén (block)
    // Máy giặt: từng việc hay gặp
    'may-giat-ve-sinh': '300.000đ', // Vệ sinh lồng giặt
    'may-giat-khong-cap-nuoc': '300.000đ', // Sửa máy không cấp nước
    'may-giat-khong-xa-nuoc': '350.000đ', // Sửa máy không xả nước
    'may-giat-khong-len-nguon': '350.000đ', // Sửa máy không lên nguồn
    'may-giat-khong-vat': '400.000đ', // Sửa máy không vắt
    'may-giat-rung-lac': '450.000đ', // Sửa máy rung lắc, kêu to
    'may-giat-thay-van': '450.000đ', // Thay van cấp nước
    'may-giat-thay-mo-to-xa': '550.000đ', // Thay mô tơ xả
    'may-giat-thay-giam-xoc': '950.000đ', // Thay bộ giảm xóc
    'may-giat-thay-bac-dan': '1.600.000đ', // Thay bạc đạn, phớt
  },
  // Link nhận đơn về Google Sheet, cách lấy ghi trong google-sheet/Code.gs.
  // Để trống thì form soạn sẵn tin nhắn cho khách gửi qua Zalo.
  sheetUrl: 'https://script.google.com/macros/s/AKfycbwzdGtrGspopReiL1Eai8Xkn491FwnCGRVVAjV7ilGG3AcrUBv0Ne6Gia-gzTNKfoE/exec',
  // Địa chỉ và khu vực phục vụ giúp Google hiển thị trong kết quả tìm kiếm địa phương.
  address: '',
  area: 'Hà Nội',
  // Thông tin pháp lý, ghi đúng như trên giấy đăng ký kinh doanh. Mục để trống sẽ không hiện trên trang.
  legalName: '',
  taxCode: '',
  registration: '',
  email: '',
};
