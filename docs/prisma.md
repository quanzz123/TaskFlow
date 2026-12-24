# Hướng dẫn sử dụng Prisma 8 & PostgreSQL trong `task-flow-be`

Tài liệu này tổng hợp cấu trúc, quy trình làm việc và các lệnh thường dùng với **Prisma 8** và **PostgreSQL (Docker)** trong dự án.

---

## 1. Cấu trúc file liên quan

| File | Vai trò |
|---|---|
| `docker-compose.yml` | Chạy container PostgreSQL (`postgres:16-alpine`), lấy cấu hình từ `.env`. |
| `prisma.config.ts` | Cấu hình Prisma CLI (đường dẫn `contract.prisma` và `DATABASE_URL`). |
| `src/prisma/contract.prisma` | **Nơi khai báo database schema** (enum, model, quan hệ). |
| `src/prisma/contract.json` | File contract biên dịch tự động (không sửa tay). |
| `src/prisma/contract.d.ts` | TypeScript types sinh tự động cho autocomplete (không sửa tay). |
| `src/prisma/db.ts` | Khởi tạo client `db` kết nối PostgreSQL qua `DATABASE_URL`. |
| `src/prisma/prisma.service.ts` | Service bọc `db` để inject qua DI và tự đóng kết nối khi tắt app (`onModuleDestroy`). |
| `src/prisma/prisma.module.ts` | Module `@Global()` export `PrismaService` cho toàn bộ ứng dụng. |

---

## 2. Các lệnh thường dùng

### Docker PostgreSQL
```bash
# Bật container Postgres chạy ngầm
docker compose up -d

# Kiểm tra trạng thái container
docker compose ps

# Xem log Postgres
docker compose logs -f postgres

# Dừng container (giữ nguyên dữ liệu)
docker compose stop

# Xóa container + volume dữ liệu (reset DB trắng từ đầu)
docker compose down -v
```

### Prisma 8 CLI
```bash
# Sinh lại contract.json và contract.d.ts sau khi sửa contract.prisma
yarn contract:emit

# Khởi tạo bảng vào DB lần đầu (khi DB chưa có bảng nào)
yarn prisma db init

# Tạo migration từ thay đổi trong contract.prisma
yarn prisma migration plan

# Áp dụng các migration đang chờ vào DB
yarn prisma db migrate

# Kiểm tra trạng thái migration và DB
yarn prisma migration status
yarn prisma db verify
```

---

## 3. Quy trình khi thêm hoặc sửa Model / Cột

Mỗi khi bạn thay đổi `src/prisma/contract.prisma` (ví dụ thêm bảng `User`, thêm cột mới...):

1. Sửa file `src/prisma/contract.prisma`.
2. Cập nhật lại contract types:
   ```bash
   yarn contract:emit
   ```
3. Tạo và chạy migration lên PostgreSQL:
   ```bash
   yarn prisma migration plan
   yarn prisma db migrate
   ```
4. Dùng các field mới trong service (TypeScript sẽ tự động gợi ý theo `contract.d.ts`).

---

## 4. Cách viết Query trong NestJS Service

Inject `PrismaService` vào constructor của service:

```ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class TasksService {
  constructor(private readonly prisma: PrismaService) {}
}
```

### Các thao tác CRUD cơ bản với `this.prisma.orm.public.<Model>`

- **Lấy danh sách (có lọc & sắp xếp):**
  ```ts
  return this.prisma.orm.public.Task
    .where((t) => t.status.eq('TODO'))
    .where((t) => t.title.ilike('%nest%'))
    .orderBy((t) => t.createdAt.desc())
    .all();
  ```
- **Lấy 1 bản ghi theo khóa chính (trả về `Row | null`):**
  ```ts
  const task = await this.prisma.orm.public.Task.first({ id });
  ```
- **Tạo mới (trả về bản ghi vừa tạo):**
  ```ts
  return this.prisma.orm.public.Task.create({
    title: 'Học Prisma 8',
    description: 'Kết nối NestJS với Postgres',
  });
  ```
- **Cập nhật 1 bản ghi khớp điều kiện (trả về `Row | null`):**
  ```ts
  const updated = await this.prisma.orm.public.Task
    .where({ id })
    .updateFirst({ status: 'DONE' });
  ```
- **Xóa 1 bản ghi khớp điều kiện (trả về `Row | null`):**
  ```ts
  const deleted = await this.prisma.orm.public.Task
    .where({ id })
    .deleteFirst();
  ```

> **Lưu ý với Prisma 8:**
> - Các lệnh `updateFirst`, `updateAll`, `deleteFirst`, `deleteAll` **bắt buộc** phải có `.where(...)` trước đó để tránh sửa/xóa nhầm toàn bảng.
> - Kết quả `.all()` chỉ nên `await` **1 lần** (lưu vào biến nếu cần dùng lại nhiều lần).

---

## 5. Lưu ý & lỗi thường gặp trong dự án

1. **Lỗi `ERR_MODULE_NOT_FOUND` khi chạy `yarn start:dev` sau khi chạy `prisma orm init`:**
   - Do `prisma orm init` tự đổi `tsconfig.json` sang `"module": "preserve"`.
   - Dự án NestJS này dùng CommonJS: giữ `"module": "nodenext"` và `"moduleResolution": "nodenext"` trong `tsconfig.json`, và trong `src/prisma/db.ts` dùng `import contractJson from './contract.json';` (không thêm `with { type: 'json' }`).
2. **Đổi `DB_USER` / `DB_PASSWORD` / `DB_NAME` trong `.env` nhưng container Postgres không nhận:**
   - Postgres chỉ đọc 3 biến đó khi khởi tạo volume lần đầu. Muốn áp dụng giá trị mới khi học, chạy `docker compose down -v && docker compose up -d` rồi chạy lại `yarn prisma db init` (hoặc `yarn prisma db migrate`).
3. **Nên commit `contract.json` và `contract.d.ts`:**
   - Theo hướng dẫn Prisma 8, commit cả `contract.prisma`, `contract.json` và `contract.d.ts` lên Git để đồng bộ type giữa các máy.
