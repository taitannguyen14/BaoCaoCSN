
# TraoSách TVU

**Nền tảng trao đổi sách dành cho cộng đồng sinh viên Trường Đại học Trà Vinh**

## 1. Giới thiệu dự án

TraoSách TVU là website hỗ trợ sinh viên Trường Đại học Trà Vinh đăng tin, tìm kiếm và trao đổi sách, giáo trình. Dự án hướng đến việc kết nối sinh viên, tiết kiệm chi phí mua tài liệu học tập và lan tỏa văn hóa chia sẻ tri thức trong cộng đồng.

## 2. Mục tiêu

- Xây dựng môi trường trao đổi sách trực tuyến dành cho sinh viên.
- Giúp người dùng dễ dàng tìm kiếm sách và tài liệu học tập.
- Hỗ trợ đăng bán hoặc trao đổi sách đã qua sử dụng.
- Tăng khả năng kết nối giữa người có sách và người cần sách.
- Góp phần tiết kiệm chi phí học tập và tái sử dụng tài liệu.

## 3. Chức năng chính

### Dành cho khách truy cập
- Truy cập trang chủ và xem danh sách sách.
- Tìm kiếm sách theo tên sách, tác giả.
- Lọc sách theo danh mục.
- Sắp xếp sách theo thời gian đăng và giá.
- Xem thông tin chi tiết sách.

### Dành cho thành viên
- Đăng ký tài khoản.
- Đăng nhập và đăng xuất.
- Đăng tin sách kèm hình ảnh và thông tin mô tả.
- Chỉnh sửa và xóa tin đăng theo quyền được cấp.
- Liên hệ với người đăng sách.

### Dành cho quản trị viên
- Xem thông tin tổng quan hệ thống.
- Quản lý danh sách sách.
- Quản lý thành viên.
- Theo dõi tin nhắn liên hệ.
- Thực hiện các chức năng quản trị theo quyền tài khoản.

## 4. Công nghệ sử dụng

| Thành phần | Công nghệ |
|---|---|
| Giao diện | HTML5 |
| Thiết kế | CSS3 |
| Xử lý giao diện | JavaScript |
| Backend | Node.js |
| Framework backend | Express.js |
| Lưu trữ dữ liệu | JSON |
| Mã hóa mật khẩu | bcryptjs |
| Xác thực | JSON Web Token (JWT) |
| Tải hình ảnh | Multer |

**Lưu ý:** Dự án sử dụng API và các tệp JSON để lưu trữ dữ liệu, không sử dụng SQL Server.

## 5. Cài đặt và khởi chạy

### Yêu cầu
- Cài đặt Node.js.
- Có trình duyệt web.
- Có mã nguồn dự án TraoSách TVU.

### Bước 1: Mở thư mục dự án

Mở thư mục chứa mã nguồn TraoSách TVU bằng Visual Studio Code.

### Bước 2: Mở Terminal tại thư mục backend

Di chuyển Terminal đến thư mục `backend`:

```bash
cd backend
```

Nếu Terminal chưa ở thư mục gốc dự án, hãy sử dụng đường dẫn backend thực tế trên máy tính.

### Bước 3: Cài đặt thư viện

```bash
npm install
```

### Bước 4: Khởi động máy chủ

```bash
node server.js
```

Khi máy chủ hoạt động thành công, truy cập website:

```text
http://localhost:3000
```

## 6. Các địa chỉ API

| Địa chỉ | Chức năng |
|---|---|
| `/api/health` | Kiểm tra trạng thái API |
| `/api/books` | Lấy danh sách sách |
| `/api/categories` | Lấy danh sách danh mục |
| `/api/auth/...` | Các chức năng xác thực |
| `/api/admin/...` | Các chức năng quản trị |

API danh sách sách hỗ trợ tìm kiếm, lọc danh mục và sắp xếp theo các tham số được xử lý trong backend.

## 7. Lưu trữ dữ liệu

TraoSách TVU sử dụng các tệp JSON để lưu trữ dữ liệu của hệ thống, bao gồm:

- Thông tin tài khoản người dùng.
- Thông tin sách.
- Danh mục sách.
- Tin nhắn liên hệ.

Hình ảnh sách được tải lên và lưu trong thư mục upload do backend cấu hình.

## 8. Vai trò người dùng

- **Khách:** Có thể truy cập và xem các nội dung công khai.
- **Thành viên:** Có thể đăng nhập và sử dụng các chức năng dành cho tài khoản thành viên.
- **Chủ:** Có quyền truy cập các chức năng quản trị hệ thống.

## 9. Lưu ý khi sử dụng

- Phải khởi động backend trước khi sử dụng website.
- Không đóng Terminal khi đang chạy máy chủ.
- Không tự ý xóa các tệp JSON chứa dữ liệu.
- Nên sao lưu dữ liệu và hình ảnh định kỳ.
- Địa chỉ `localhost:3000` chỉ sử dụng để truy cập website trên máy đang chạy máy chủ.

## 10. Thông tin dự án

- **Tên dự án:** TraoSách TVU
- **Trường:** Đại học Trà Vinh
- **Đơn vị:** Trường Kỹ thuật và Công nghệ
- **Định hướng:** Kết nối sinh viên thông qua hoạt động chia sẻ và trao đổi sách.

---

**TraoSách TVU – Sách hay trao tay, tri thức lan xa!**
