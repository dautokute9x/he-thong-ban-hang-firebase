# 🛒 Hệ Thống Quản Lý Cửa Hàng & Website Bán Hàng (Firebase)

Dự án xây dựng một hệ thống E-commerce hoàn chỉnh bao gồm trang Quản trị (Admin) và trang Cửa hàng (Shop) hoạt động thời gian thực (Real-time).

## 🌟 Tính Năng Chính

### 1. Trang Quản Trị (Admin Panel) - `index.html`
* **Bảo mật:** Đăng nhập/Đăng xuất bằng tài khoản Admin (Firebase Auth).
* **Dashboard:** Xem biểu đồ trạng thái đơn hàng, thống kê tổng doanh thu, khách hàng.
* **Quản lý Sản phẩm:** Thêm, Sửa, Xóa sản phẩm (Tên, Giá, Kho, Danh mục, Ảnh).
* **Quản lý Đơn hàng:** Xem danh sách đơn, xem chi tiết từng món trong đơn, in hóa đơn, cập nhật trạng thái (Đang xử lý -> Hoàn thành).
* **Quản lý Khách hàng:** Tự động lưu thông tin khách và tổng chi tiêu.
* **Quản lý Banner:** Thay đổi banner quảng cáo ngoài trang chủ.

### 2. Trang Cửa Hàng (Storefront) - `shop.html`
* **Hiển thị:** Banner quảng cáo (Slide), Danh sách sản phẩm theo lưới.
* **Tìm kiếm & Lọc:** Tìm theo tên, Lọc theo danh mục, Sắp xếp theo giá.
* **Chi tiết sản phẩm:** Xem chi tiết, gợi ý sản phẩm liên quan.
* **Giỏ hàng:** Thêm/Xóa sản phẩm, tính tổng tiền.
* **Đặt hàng:** Nhập thông tin (Tên, Email, SĐT), tự động trừ kho, tự động lưu khách hàng.
* **Thanh toán:** Tích hợp mã VietQR tự động theo số tiền đơn hàng.
* **Tra cứu:** Tra cứu lịch sử đơn hàng theo số điện thoại.

---

## 🛠️ Công Nghệ Sử Dụng

* **Frontend:** HTML5, CSS3, JavaScript (Vanilla).
* **UI Framework:** Bootstrap 5 (Giao diện), SweetAlert2 (Thông báo đẹp), Chart.js (Biểu đồ), FontAwesome (Icon).
* **Backend (BaaS):** Google Firebase.
    * **Firestore:** Cơ sở dữ liệu NoSQL thời gian thực.
    * **Authentication:** Xác thực đăng nhập Admin.
    * **Storage:** (Tùy chọn) Lưu trữ ảnh sản phẩm.
    * **Hosting:** Đưa web lên mạng.

---

## 📂 Cấu Trúc Thư Mục

* `index.html`: Giao diện trang Quản trị (Admin).
* `app.js`: Logic xử lý cho trang Admin (Bảo mật, CRUD dữ liệu).
* `style.css`: CSS tùy chỉnh cho trang Admin.
* `shop.html`: Giao diện trang Cửa hàng cho khách.
* `shop.app.js`: Logic xử lý cho trang Cửa hàng (Giỏ hàng, Đặt hàng, Lọc).
* `shop.style.css`: CSS tùy chỉnh cho trang Cửa hàng.
* `product-detail.html`: Trang xem chi tiết 1 sản phẩm.
* `product-detail.js`: Logic tải dữ liệu chi tiết và sản phẩm liên quan.

---

## ⚙️ Cài Đặt & Chạy

### 1. Chạy cục bộ (Local)
* Cài đặt **Visual Studio Code**.
* Cài Extension **"Live Server"**.
* Chuột phải vào `index.html` hoặc `shop.html` -> Chọn **"Open with Live Server"**.

### 2. Cấu hình Firebase
Để dự án hoạt động, cần thay thế đoạn `const firebaseConfig` trong các file `.js` bằng cấu hình thật:

```javascript
const firebaseConfig = {
  apiKey: "AIzaSyD3Qu82_RqA9nl9_La7aTv74bgSoNrso0s",
  authDomain: "quanlybanhang-83aca.firebaseapp.com",
  projectId: "quanlybanhang-83aca",
  storageBucket: "quanlybanhang-83aca.appspot.com",
  messagingSenderId: "364273677500",
  appId: "1:364273677500:web:eac6b63a4b0bd92a7c8cb9",
  measurementId: "G-2JXL9ZNJTS",
};

rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isAdmin() { return request.auth != null; }
    
    match /products/{document=**} { allow read: if true; allow write: if isAdmin(); allow update: if true; }
    match /banners/{document=**} { allow read: if true; allow write: if isAdmin(); }
    match /orders/{document=**} { allow create, read: if true; allow update, delete: if isAdmin(); }
    match /customers/{document=**} { allow read, create, update: if true; allow delete: if isAdmin(); }
  }
}
🚀 Triển khai lên Internet (Deploy)
Sử dụng Firebase Hosting:

Cài Node.js.

Chạy lệnh: npm install -g firebase-tools

Đăng nhập: firebase login

Khởi tạo: firebase init (Chọn Hosting).

Đẩy lên: firebase deploy