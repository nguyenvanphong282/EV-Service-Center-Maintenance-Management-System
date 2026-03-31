# ⚡ EV Service Center — Maintenance Management System

Hệ thống quản lý bảo dưỡng và sửa chữa xe điện, xây dựng theo kiến trúc **Microservices** với Spring Boot + React.

> 📖 Xem mô tả chi tiết dự án tại [Mota.md](./Mota.md)

---

## 📋 Mục Lục

- [Yêu cầu hệ thống](#-yêu-cầu-hệ-thống)
- [Cài đặt và chạy nhanh với Docker](#-cài-đặt-và-chạy-nhanh-với-docker)
- [Chạy từng service riêng lẻ (Development)](#-chạy-từng-service-riêng-lẻ-development)
- [Cấu hình](#-cấu-hình)
- [Tài khoản mặc định](#-tài-khoản-mặc-định)
- [Kiến trúc hệ thống](#-kiến-trúc-hệ-thống)
- [API Endpoints](#-api-endpoints)
- [Cấu trúc thư mục](#-cấu-trúc-thư-mục)
- [Xử lý sự cố](#-xử-lý-sự-cố)

---

## 💻 Yêu cầu hệ thống

### Chạy bằng Docker (Khuyến nghị)

| Phần mềm | Phiên bản tối thiểu |
|---|---|
| [Docker](https://www.docker.com/products/docker-desktop/) | 20.10+ |
| [Docker Compose](https://docs.docker.com/compose/) | 2.0+ |

### Chạy thủ công (Development)

| Phần mềm | Phiên bản tối thiểu |
|---|---|
| [Java JDK](https://adoptium.net/) | 17+ |
| [Maven](https://maven.apache.org/) | 3.8+ |
| [Node.js](https://nodejs.org/) | 18+ |
| [npm](https://www.npmjs.com/) | 9+ |
| [MySQL](https://dev.mysql.com/downloads/) | 8.0 |

---

## 🐳 Cài đặt và chạy nhanh với Docker

### Bước 1: Clone repository

```bash
git clone https://github.com/TvhBao-23/EV-Service-Center-Maintenance-Management-System.git
cd EV-Service-Center-Maintenance-Management-System
```

### Bước 2: Khởi chạy toàn bộ hệ thống

```bash
docker-compose up --build
```

> ⏱️ Lần đầu chạy có thể mất **5–10 phút** để tải image và build các service.

### Bước 3: Truy cập ứng dụng

| Thành phần | URL |
|---|---|
| 🌐 **Frontend** | [http://localhost:3000](http://localhost:3000) |
| 🔀 **API Gateway** | [http://localhost:8090](http://localhost:8090) |
| 🗄️ **MySQL** | `localhost:3307` (user: `root`, pass: `password`) |

### Các lệnh Docker hữu ích

```bash
# Chạy ở chế độ nền (detached)
docker-compose up -d --build

# Xem logs của một service cụ thể
docker-compose logs -f authservice
docker-compose logs -f frontend

# Dừng toàn bộ hệ thống
docker-compose down

# Dừng và xóa dữ liệu database (reset hoàn toàn)
docker-compose down -v

# Rebuild một service cụ thể
docker-compose up --build authservice

# Xem trạng thái các container
docker-compose ps
```

---

## 🔧 Chạy từng service riêng lẻ (Development)

### 1. Chuẩn bị Database

Cài đặt MySQL 8.0 và tạo database:

```sql
CREATE DATABASE ev_service_center CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Chạy các file migration theo thứ tự trong thư mục `mysql-init/`:

```bash
mysql -u root -p ev_service_center < mysql-init/00_complete_schema.sql
mysql -u root -p ev_service_center < mysql-init/01_init.sql
mysql -u root -p ev_service_center < mysql-init/02_add_messages_table.sql
mysql -u root -p ev_service_center < mysql-init/03_service_parts_mapping.sql
mysql -u root -p ev_service_center < mysql-init/04_password_reset.sql
mysql -u root -p ev_service_center < mysql-init/05_subscriptions_tables.sql
mysql -u root -p ev_service_center < mysql-init/05_insert_packages.sql
mysql -u root -p ev_service_center < mysql-init/06_update_payments_subscription.sql
mysql -u root -p ev_service_center < mysql-init/07_add_battery_services.sql
mysql -u root -p ev_service_center < mysql-init/99_migrate_new_tables.sql
mysql -u root -p ev_service_center < mysql-init/100_add_maintenance_intervals.sql
```

> **Lưu ý:** Khi chạy local, cần sửa `spring.datasource.url` trong các file `application.properties` của mỗi service — đổi `mysql` thành `localhost` và port `3306` (hoặc port MySQL local của bạn).

### 2. Chạy Backend Services

Mỗi service là một project Maven độc lập. Mở terminal riêng cho mỗi service:

```bash
# Auth Service (Port 8081)
cd backend/authservice
mvn spring-boot:run

# Customer Service (Port 8082)
cd backend/customerservice
mvn spring-boot:run

# Staff Service (Port 8083)
cd backend/staffservice
mvn spring-boot:run

# Payment Service (Port 8084)
cd backend/paymentservice
mvn spring-boot:run

# Admin Service (Port 8085)
cd backend/adminservice
mvn spring-boot:run

# Parts Inventory Service (Port 8086)
cd backend/parts-inventory-service
mvn spring-boot:run

# Maintenance Service (Port 8080)
cd backend/maintenance
mvn spring-boot:run

# API Gateway (Port 8090)
cd backend/gateway
mvn spring-boot:run
```

> **Thứ tự khởi chạy khuyến nghị:** MySQL → Auth → Customer → Staff → Payment → Maintenance → Parts Inventory → Admin → Gateway

### 3. Chạy Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend sẽ chạy tại [http://localhost:5173](http://localhost:5173)

---

## ⚙️ Cấu hình

### Thông tin kết nối Database (mặc định)

| Thuộc tính | Giá trị |
|---|---|
| Host | `mysql` (Docker) / `localhost` (local) |
| Port | `3306` (trong Docker) / `3307` (mapped ra ngoài) |
| Database | `ev_service_center` |
| Username | `root` |
| Password | `password` |

### Cấu hình JWT

| Thuộc tính | Giá trị |
|---|---|
| Secret Key | (xem trong `application.properties` của authservice) |
| Thời hạn token | 24 giờ (86400000 ms) |

### Cấu hình Email (cho tính năng quên mật khẩu)

Đặt biến môi trường trước khi chạy:

```bash
# Windows (PowerShell)
$env:MAIL_USERNAME = "your-email@gmail.com"
$env:MAIL_PASSWORD = "your-app-specific-password"

# Linux / macOS
export MAIL_USERNAME=your-email@gmail.com
export MAIL_PASSWORD=your-app-specific-password
```

> **Lưu ý:** Cần sử dụng [App Password](https://support.google.com/accounts/answer/185833) của Gmail, không dùng mật khẩu tài khoản thông thường. Nếu không cấu hình email, hệ thống sẽ ghi OTP ra log thay vì gửi email.

---

## 👤 Tài khoản mặc định

Sau khi chạy migration `01_init.sql`, hệ thống sẽ có các tài khoản sau:

| Vai trò | Email | Mật khẩu | Ghi chú |
|---|---|---|---|
| Admin | (xem trong `01_init.sql`) | (xem trong `01_init.sql`) | Quản trị toàn hệ thống |
| Staff | (xem trong `01_init.sql`) | (xem trong `01_init.sql`) | Nhân viên tiếp nhận |
| Technician | (xem trong `01_init.sql`) | (xem trong `01_init.sql`) | Kỹ thuật viên |
| Customer | Tự đăng ký | — | Đăng ký qua trang Register |

> 📌 Mật khẩu trong database được mã hóa **BCrypt**. Xem file `mysql-init/01_init.sql` để biết email và mật khẩu gốc.

---

## 🏗️ Kiến trúc hệ thống

```
                    ┌──────────────────────┐
                    │   Frontend (React)   │
                    │    :3000 / :5173     │
                    └──────────┬───────────┘
                               │
                    ┌──────────▼───────────┐
                    │    API Gateway       │
                    │       :8090          │
                    └──┬──┬──┬──┬──┬──┬───┘
                       │  │  │  │  │  │
          ┌────────────┘  │  │  │  │  └────────────┐
          │       ┌───────┘  │  │  └───────┐       │
          ▼       ▼          ▼  ▼          ▼       ▼
       ┌──────┐┌──────┐┌──────┐┌──────┐┌──────┐┌──────┐
       │ Auth ││Custom││Staff ││Pay-  ││Main- ││Parts │
       │:8081 ││:8082 ││:8083 ││:8084 ││:8080 ││:8086 │
       └──┬───┘└──┬───┘└──┬───┘└──┬───┘└──┬───┘└──┬───┘
          │       │       │       │       │       │
          └───────┴───────┴───┬───┴───────┴───────┘
                              │
                    ┌─────────▼─────────┐
                    │   MySQL 8.0       │
                    │     :3307         │
                    └───────────────────┘
                              ▲
                    ┌─────────┴─────────┐
                    │  Admin Service    │
                    │     :8085         │
                    │ (aggregates data  │
                    │  from other svc)  │
                    └───────────────────┘
```

### Danh sách Services

| Service | Port | Chức năng chính |
|---|---|---|
| **API Gateway** | 8090 | Routing, CORS |
| **Auth Service** | 8081 | Đăng ký, đăng nhập, JWT, quên mật khẩu |
| **Customer Service** | 8082 | Quản lý xe, đặt lịch hẹn, thanh toán, gói dịch vụ |
| **Staff Service** | 8083 | Quản lý lịch hẹn, phân công KTV, phiếu tiếp nhận, báo cáo, nhắn tin, phụ tùng |
| **Payment Service** | 8084 | Xử lý thanh toán (cash, card, bank_transfer, e_wallet) |
| **Admin Service** | 8085 | Dashboard tổng hợp (gọi các service khác via REST) |
| **Maintenance Service** | 8080 | Quản lý Service Orders, checklists, phân công KTV |
| **Parts Inventory** | 8086 | Quản lý phụ tùng, tồn kho, giao dịch nhập/xuất |

---

## 📡 API Endpoints

Tất cả API đều qua Gateway tại `http://localhost:8090`.

### Auth (`/api/auth`)

| Method | Endpoint | Mô tả |
|---|---|---|
| POST | `/api/auth/register` | Đăng ký tài khoản |
| POST | `/api/auth/login` | Đăng nhập, nhận JWT token |
| POST | `/api/auth/change-password` | Đổi mật khẩu (cần JWT) |
| GET | `/api/auth/me` | Thông tin user hiện tại (cần JWT) |
| POST | `/api/auth/forgot-password/request` | Gửi OTP reset mật khẩu |
| POST | `/api/auth/forgot-password/verify` | Xác minh OTP |
| POST | `/api/auth/forgot-password/reset` | Đặt mật khẩu mới |

### Customer (`/api/customers`)

| Method | Endpoint | Mô tả |
|---|---|---|
| GET | `/api/customers/vehicles` | Danh sách xe của customer |
| POST | `/api/customers/vehicles` | Thêm xe mới |
| POST | `/api/customers/appointments` | Đặt lịch hẹn |
| GET | `/api/customers/appointments` | Xem lịch hẹn |
| GET | `/api/customers/services` | Danh sách dịch vụ |
| GET | `/api/customers/payments` | Lịch sử thanh toán |
| GET | `/api/customers/subscriptions` | Gói dịch vụ đã đăng ký |
| GET | `/api/customers/tracking` | Theo dõi tiến trình |

### Staff (`/api/staff`)

| Method | Endpoint | Mô tả |
|---|---|---|
| GET | `/api/staff/appointments` | Tất cả lịch hẹn |
| PUT | `/api/staff/appointments/{id}/status` | Cập nhật trạng thái |
| GET | `/api/staff/customers` | Danh sách khách hàng |
| GET | `/api/staff/vehicles` | Danh sách xe |
| GET | `/api/staff/technicians` | Danh sách KTV |
| POST | `/api/staff/assignments` | Phân công KTV |
| POST | `/api/staff/service-receipts` | Tạo phiếu tiếp nhận |
| POST | `/api/staff/checklists` | Tạo checklist kiểm tra |
| POST | `/api/staff/maintenance-reports` | Tạo báo cáo bảo dưỡng |
| POST | `/api/staff/users` | Tạo tài khoản staff/KTV |

### Payment (`/api/payment`)

| Method | Endpoint | Mô tả |
|---|---|---|
| POST | `/api/payment/payments` | Tạo thanh toán |
| GET | `/api/payment/payments/{id}` | Chi tiết thanh toán |
| GET | `/api/payment/payments/customer/{id}` | Thanh toán theo khách |

### Maintenance (`/api/maintenance`)

| Method | Endpoint | Mô tả |
|---|---|---|
| POST | `/api/maintenance/service-orders` | Tạo đơn bảo dưỡng |
| GET | `/api/maintenance/service-orders` | Danh sách đơn |
| PUT | `/api/maintenance/service-orders/{id}/assign-technician` | Phân công KTV |
| PUT | `/api/maintenance/service-orders/{id}/complete` | Hoàn thành đơn |

### Parts Inventory (`/api/parts`, `/api/inventory`, `/api/transactions`)

| Method | Endpoint | Mô tả |
|---|---|---|
| GET | `/api/parts` | Danh sách phụ tùng |
| POST | `/api/parts` | Thêm phụ tùng |
| GET | `/api/inventory` | Tồn kho |
| GET | `/api/inventory/low-stock` | Phụ tùng sắp hết |
| POST | `/api/transactions` | Tạo giao dịch nhập/xuất kho |

### Admin (`/api/admin`)

| Method | Endpoint | Mô tả |
|---|---|---|
| GET | `/api/admin/dashboard/summary` | Tổng quan hệ thống |
| GET | `/api/admin/dashboard/recent-activities` | Hoạt động gần đây |
| GET | `/api/admin/dashboard/staff-count` | Số lượng nhân viên |

> 🔐 Hầu hết API yêu cầu JWT token trong header: `Authorization: Bearer <token>`

---

## 📁 Cấu trúc thư mục

```
EV-Service-Center-Maintenance-Management-System/
│
├── docker-compose.yml          # Docker Compose — 10 containers
├── database-overview.sql       # Tổng quan schema (30 bảng)
├── Mota.md                     # Mô tả chi tiết dự án
├── README.md                   # Hướng dẫn (file này)
│
├── mysql-init/                 # SQL migration scripts (chạy theo thứ tự)
│   ├── 00_complete_schema.sql  # Schema đầy đủ
│   ├── 01_init.sql             # Dữ liệu khởi tạo (tài khoản, dịch vụ mẫu)
│   ├── 02_add_messages_table.sql
│   ├── 03_service_parts_mapping.sql
│   ├── 04_password_reset.sql
│   ├── 05_subscriptions_tables.sql
│   ├── 05_insert_packages.sql
│   ├── 06_update_payments_subscription.sql
│   ├── 07_add_battery_services.sql
│   ├── 99_migrate_new_tables.sql
│   └── 100_add_maintenance_intervals.sql
│
├── mysql-config/
│   └── my.cnf                  # Cấu hình MySQL
│
├── backend/
│   ├── gateway/                # API Gateway          — :8090
│   ├── authservice/            # Auth Service         — :8081
│   ├── customerservice/        # Customer Service     — :8082
│   ├── staffservice/           # Staff Service        — :8083
│   ├── paymentservice/         # Payment Service      — :8084
│   ├── adminservice/           # Admin Service        — :8085
│   ├── parts-inventory-service/# Parts Inventory      — :8086
│   └── maintenance/            # Maintenance Service  — :8080
│
└── frontend/                   # React SPA            — :3000/:5173
    ├── src/
    │   ├── pages/              # 16 trang (Login, Booking, Staff, Admin...)
    │   ├── components/         # Components tái sử dụng
    │   ├── contexts/           # React Context (AuthContext)
    │   ├── hooks/              # Custom hooks
    │   ├── lib/                # API config, store
    │   └── utils/              # Tiện ích (date, export PDF/Excel)
    ├── package.json
    ├── vite.config.js
    ├── tailwind.config.js
    ├── nginx.conf              # Nginx config (production)
    └── Dockerfile
```

---

## 🐛 Xử lý sự cố

### 1. Container không khởi động được

```bash
# Xem log chi tiết
docker-compose logs <service-name>

# Ví dụ
docker-compose logs authservice
```

### 2. Lỗi kết nối database

- Đảm bảo MySQL container đã chạy xong (có thể mất 30–60s lần đầu):
  ```bash
  docker-compose logs mysql
  # Tìm dòng: "ready for connections"
  ```
- Nếu lỗi persist, thử restart:
  ```bash
  docker-compose restart authservice
  ```

### 3. Port đã bị chiếm

Nếu port đã được sử dụng bởi ứng dụng khác:

```bash
# Windows — Tìm process đang dùng port
netstat -aon | findstr :8081

# Dừng process
taskkill /PID <PID> /F
```

Hoặc thay đổi port mapping trong `docker-compose.yml`.

### 4. Lỗi CORS khi gọi API từ frontend

- Đảm bảo API Gateway đang chạy tại port `8090`
- Frontend phải gọi API qua Gateway, không gọi trực tiếp service
- Kiểm tra `application.yml` của gateway có đúng allowedOrigins

### 5. Reset toàn bộ dữ liệu

```bash
docker-compose down -v
docker-compose up --build
```

> ⚠️ Lệnh `down -v` sẽ **xóa toàn bộ dữ liệu** trong MySQL volume.

---

## 📄 License

Dự án này được phát triển cho mục đích học tập và nghiên cứu.
