# Tài liệu Step-by-Step: Xây dựng `task-flow-be` với NestJS 12

Tài liệu này ghi lại đầy đủ từng bước xây dựng backend **TaskFlow** từ lúc khởi tạo dự án cho đến **Rate Limiting** — dùng để ôn tập hoặc dựng lại một dự án NestJS tương tự từ đầu.

> Xem thêm tài liệu chi tiết về Prisma 8 & Docker PostgreSQL tại [prisma.md](./prisma.md).

---

## Mục lục
1. [Khởi tạo dự án NestJS](#bước-1-khởi-tạo-dự-án-nestjs)
2. [Cấu hình `ValidationPipe` toàn cục](#bước-2-cấu-hình-validationpipe-toàn-cục)
3. [Biến môi trường (`@nestjs/config` + Zod) & CORS](#bước-3-biến-môi-trường-nestjsconfig--zod--cors)
4. [Tạo module `tasks` đầu tiên (in-memory)](#bước-4-tạo-module-tasks-đầu-tiên-in-memory)
5. [Docker PostgreSQL & Prisma 8](#bước-5-docker-postgresql--prisma-8)
6. [Thêm model `User` & quan hệ `1-n` (`User` – `Task`)](#bước-6-thêm-model-user--quan-hệ-1-n-user--task)
7. [Authentication với `@nestjs/authentication`](#bước-7-authentication-với-nestjsauthentication)
8. [Phân quyền sở hữu dữ liệu (`userId`) cho `TasksModule`](#bước-8-phân-quyền-sở-hữu-dữ-liệu-userid-cho-tasksmodule)
9. [Pagination, Filtering & Sorting](#bước-9-pagination-filtering--sorting)
10. [Request Lifecycle: Exception Filter & Interceptors](#bước-10-request-lifecycle-exception-filter--interceptors)
11. [Tài liệu API với Swagger / OpenAPI](#bước-11-tài-liệu-api-với-swagger--openapi)
12. [Kiểm thử: Unit Test & E2E Test](#bước-12-kiểm-thử-unit-test--e2e-test)
13. [Rate Limiting với `@nestjs/throttler`](#bước-13-rate-limiting-với-nestjsthrottler)
14. [Cấu trúc thư mục & các lưu ý quan trọng](#phụ-lục-cấu-trúc-thư-mục--các-lưu-ý-quan-trọng)

---

## Bước 1: Khởi tạo dự án NestJS

Khởi tạo project mới bằng Nest CLI và cài dependencies bằng **Yarn**:

```bash
yarn global add @nestjs/cli
nest new task-flow-be --package-manager yarn
cd task-flow-be
yarn start:dev
```

Các script chính trong `package.json`:
- `yarn start:dev` — chạy chế độ dev (watch reload).
- `yarn build` — biên dịch ra `dist/`.
- `yarn lint` — kiểm tra code bằng `oxlint`.
- `yarn test` / `yarn test:e2e` — chạy unit test / e2e test với Jest.

---

## Bước 2: Cấu hình `ValidationPipe` toàn cục

Cài `class-validator` và `class-transformer`:

```bash
yarn add class-validator class-transformer
```

Trong `src/main.ts`, kích hoạt `ValidationPipe` toàn cục:

```ts
app.useGlobalPipes(
  new ValidationPipe({
    whitelist: true,            // tự loại bỏ field không có trong DTO
    forbidNonWhitelisted: true, // báo lỗi 400 nếu client gửi field lạ
    transform: true,            // tự ép kiểu dữ liệu theo DTO / @Type()
  }),
);
```

---

## Bước 3: Biến môi trường (`@nestjs/config` + Zod) & CORS

Cài package:

```bash
yarn add @nestjs/config zod
```

1. Tạo **`.env.example`** (commit lên Git) và copy thành **`.env`** (được `.gitignore` bỏ qua):
   ```env
   NODE_ENV=development
   PORT=3000

   DB_HOST=localhost
   DB_PORT=5432
   DB_USER=postgres
   DB_PASSWORD=your_password
   DB_NAME=taskflow
   DATABASE_URL=postgresql://postgres:your_password@localhost:5432/taskflow

   CORS_ORIGINS=http://localhost:5173

   JWT_SECRET=thay-bang-chuoi-random-it-nhat-32-ky-tu
   JWT_EXPIRES_IN=7d
   ```

2. Tạo schema validate tại **`src/config/env.schema.ts`** (fail-fast khi thiếu/sai biến môi trường lúc khởi động):
   ```ts
   import type { Duration } from '@nestjs/authentication';
   import { z } from 'zod';

   export const envSchema = z.object({
     NODE_ENV: z
       .enum(['development', 'production', 'test'])
       .default('development'),
     PORT: z.coerce.number().int().positive().default(3000),

     DB_HOST: z.string().min(1),
     DB_PORT: z.coerce.number().int().positive().default(5432),
     DB_USER: z.string().min(1),
     DB_PASSWORD: z.string().min(1),
     DB_NAME: z.string().min(1),
     DATABASE_URL: z.string().min(1),

     CORS_ORIGINS: z.string().default('http://localhost:5173'),

     JWT_SECRET: z.string().min(32, 'JWT_SECRET phải có ít nhất 32 ký tự'),
     JWT_EXPIRES_IN: z
       .string()
       .regex(/^\d+(ms|s|m|h|d|w)$/, 'JWT_EXPIRES_IN phải có định dạng như 15m, 1h, 7d')
       .default('7d')
       .transform((val) => val as Duration),
   });

   export type EnvConfig = z.infer<typeof envSchema>;
   ```
   > Lưu ý: tham số thứ 2 của `.min(32, '...')` là **thông báo lỗi**, không phải giá trị mặc định. Giá trị mặc định phải dùng `.default(...)`, và **không** đặt secret cố định trong `.default(...)` cho `JWT_SECRET`.

3. Đăng ký trong **`src/app.module.ts`**:
   ```ts
   ConfigModule.forRoot({
     isGlobal: true, // mọi module khác inject ConfigService không cần import lại
     validationSchema: envSchema,
   }),
   ```

4. Đọc `PORT` và `CORS_ORIGINS` trong **`src/main.ts`**:
   ```ts
   const configService = app.get(ConfigService<EnvConfig, true>);
   const port = configService.get('PORT', { infer: true });
   const corsOrigins = configService.get('CORS_ORIGINS', { infer: true });

   app.enableCors({
     origin: corsOrigins.split(',').map((o) => o.trim()).filter(Boolean),
     credentials: true,
   });
   ```

---

## Bước 4: Tạo module `tasks` đầu tiên (in-memory)

Sinh khung module bằng Nest CLI (dùng `yarn` thay `npx`):

```bash
yarn nest g module tasks
yarn nest g controller tasks --no-spec
yarn nest g service tasks --no-spec
```

- Tạo `src/tasks/task.model.ts` định nghĩa `enum TaskStatus { TODO, IN_PROGRESS, DONE }`.
- Tạo DTO trong `src/tasks/dto/`: `create-task.dto.ts`, `update-task.dto.ts`, `get-tasks-filter.dto.ts`.
- Trong `TasksController`: dùng `@Body()`, `@Query()`, `@Param('id', ParseIntPipe)`, `@HttpCode(HttpStatus.NO_CONTENT)` cho `@Delete(':id')`.
- Trong `TasksService`: triển khai CRUD (ban đầu lưu mảng in-memory để nắm chắc DI, DTO, `ValidationPipe` và `NotFoundException` trước khi gắn DB).

---

## Bước 5: Docker PostgreSQL & Prisma 8

1. Tạo **`docker-compose.yml`** ở thư mục gốc:
   ```yaml
   services:
     postgres:
       image: postgres:16-alpine
       container_name: taskflow_postgres
       restart: unless-stopped
       ports:
         - '${DB_PORT:-5432}:5432'
       environment:
         POSTGRES_USER: ${DB_USER}
         POSTGRES_PASSWORD: ${DB_PASSWORD}
         POSTGRES_DB: ${DB_NAME}
       volumes:
         - postgres_data:/var/lib/postgresql/data

   volumes:
     postgres_data:
   ```
   Khởi chạy: `docker compose up -d`.

   *Kết nối bằng pgAdmin trên máy:* Host `localhost`, Port `${DB_PORT}` (`5432`), DB `${DB_NAME}`, User `${DB_USER}`, Password `${DB_PASSWORD}`.

2. Khởi tạo **Prisma 8**:
   ```bash
   yarn add pg dotenv
   yarn add -D prisma @types/pg
   yarn prisma orm init --target postgres --authoring psl
   ```
   > **Lưu ý khi chạy `prisma orm init`:** lệnh này tự sửa `tsconfig.json` từ `nodenext` sang `preserve` và thêm `with { type: 'json' }` ở `src/prisma/db.ts`. Giữ dự án ở CommonJS bằng cách:
   > - `tsconfig.json`: giữ `"module": "nodenext"` và `"moduleResolution": "nodenext"`.
   > - `src/prisma/db.ts`: dùng `import contractJson from './contract.json';`.

3. Khai báo `model Task` trong `src/prisma/contract.prisma`, sau đó:
   ```bash
   yarn contract:emit
   yarn prisma db init
   ```

4. Tạo `src/prisma/prisma.service.ts` (bọc `db` và gọi `db.close()` trong `onModuleDestroy`) và `src/prisma/prisma.module.ts` (`@Global()`).

5. Chuyển `TasksService` từ mảng in-memory sang `this.prisma.orm.public.Task`.

---

## Bước 6: Thêm model `User` & quan hệ `1-n` (`User` – `Task`)

Cập nhật **`src/prisma/contract.prisma`**:

```prisma
// use prisma-8
capabilities {
  +postgres16
  +postgresDriver
}

enum TaskStatus {
  TODO
  IN_PROGRESS
  DONE
}

model User {
  id           Int                @id @default(autoincrement())
  email        String             @unique
  passwordHash String
  name         String?
  tasks        Task[]
  createdAt    DateTime           @default(now()) @onCreate(now())
  updatedAt    temporal.UpdatedAt
}

model Task {
  id          Int                @id @default(autoincrement())
  title       String
  description String?
  status      TaskStatus         @default(TODO)
  userId      Int
  user        User               @relation(fields: [userId], references: [id], onDelete: Cascade)
  createdAt   DateTime           @default(now()) @onCreate(now())
  updatedAt   temporal.UpdatedAt
}
```

Cập nhật contract và migrate:

```bash
yarn contract:emit
yarn prisma migration plan
yarn prisma db migrate
yarn prisma db verify
```

---

## Bước 7: Authentication với `@nestjs/authentication`

Cài gói chính chủ của NestJS 12:

```bash
yarn add @nestjs/authentication
yarn nest g module auth
yarn nest g controller auth --no-spec
yarn nest g service auth --no-spec
```

1. **Khai báo kiểu user toàn cục** (`src/auth/auth.types.ts` — *không* chứa `passwordHash`):
   ```ts
   import type {} from '@nestjs/authentication'; // cần để TypeScript resolve augmentation ở chế độ nodenext

   export interface AuthUser {
     id: number;
     email: string;
     name: string | null;
   }

   declare module '@nestjs/authentication' {
     interface AuthenticationTypes {
       user: AuthUser;
       refreshTokens: false;
     }
   }
   ```

2. **Tạo `src/auth/jwt-auth.provider.ts`**: kế thừa `JwtBearerProvider<AuthUser>`, đăng ký qua `registry.registerProvider(this, { order: 1 })`, override `validate({ sub })` để tải user mới nhất từ Postgres (không lấy `passwordHash`).

3. **Đăng ký `AuthenticationModule.forRootAsync`** trong `src/app.module.ts`:
   ```ts
   AuthenticationModule.forRootAsync({
     inject: [ConfigService],
     useFactory: (config: ConfigService<EnvConfig, true>) => ({
       accessToken: {
         key: config.get('JWT_SECRET', { infer: true }), // tối thiểu 32 bytes
         ttl: config.get('JWT_EXPIRES_IN', { infer: true }),
       },
       refreshToken: false,
     }),
   }),
   ```
   > Khi import `AuthenticationModule`, **mọi route trong app tự động bị khóa `401`**. Dùng `@Public()` cho route không cần đăng nhập.

4. **Trong `AuthService`**:
   - `register`: chuẩn hóa email (`normalizeEmail`), kiểm tra trùng email + bắt lỗi unique (`isUniqueViolation`), hash bằng `PasswordHasher.hash()`, tạo user và **await** `this.tokens.issue(String(user.id), { method: 'password' })`.
   - `login`: **luôn** gọi `this.passwordHasher.verify(dto.password, user?.passwordHash)` kể cả khi không tìm thấy user (chống timing attack), trả về `{ accessToken, expiresIn }` (hoặc kèm `user`).

5. **Trong `AuthController`**:
   - `POST /auth/register` (`@Public()`)
   - `POST /auth/login` (`@Public()`, `@HttpCode(HttpStatus.OK)`)
   - `GET /auth/me` (dùng `@CurrentUser() user: AuthUser`)

---

## Bước 8: Phân quyền sở hữu dữ liệu (`userId`) cho `TasksModule`

- Trong `TasksController`: lấy `@CurrentUser() user: AuthUser` (hoặc `@CurrentUser('id') userId: number`) ở tất cả endpoint và truyền `user.id` xuống `TasksService`.
- Trong `TasksService`:
  - `findAll`: luôn lọc `.where((t) => t.userId.eq(userId))`.
  - `create`: gắn `userId`.
  - `findOne`, `update`, `remove`: luôn lọc `{ id, userId }`, trả **`404 Not Found`** nếu không khớp (không để user B biết task của user A có tồn tại hay không).

---

## Bước 9: Pagination, Filtering & Sorting

Mở rộng `src/tasks/dto/get-tasks-filter.dto.ts`:
- Filtering: `search?`, `status?` (`TaskStatus`).
- Pagination: `page = 1` (`@Type(() => Number)`, `@Min(1)`), `limit = 10` (`@Min(1)`, `@Max(100)`).
- Sorting: `sortBy` whitelist bằng `@IsIn(['createdAt', 'updatedAt', 'title', 'status'])`, `sortOrder` (`'asc' | 'desc'`).

Trong `TasksService.findAll`, chạy song song bằng `Promise.all`:
- Lấy trang dữ liệu: `query.orderBy(...).limit(limit).offset(offset).all()`.
- Đếm tổng: `query.aggregate((a) => ({ total: a.count() }))`.
- Trả về `{ items: data, meta: { total, page, limit, totalPages, hasNextPage, hasPrevPage } }`.

---

## Bước 10: Request Lifecycle: Exception Filter & Interceptors

Thứ tự xử lý request trong NestJS:

```text
Request → Middleware → Guard → Interceptor (trước) → Pipe → Controller/Service
                                                                ↓
Response ← Exception Filter (nếu lỗi) ← Interceptor (sau) ←─────┘
```

Tạo 3 file trong `src/common/` và đăng ký qua `APP_INTERCEPTOR` / `APP_FILTER` trong `AppModule`:

1. **`src/common/interceptors/logging.interceptor.ts`**:
   - Dùng RxJS `tap({ next, error })` để bấm giờ và log `METHOD URL STATUS - Xms` (không sửa dữ liệu trả về, không log mật khẩu/token).
2. **`src/common/interceptors/transform.interceptor.ts`**:
   - Dùng RxJS `map` để chuẩn hóa mọi response thành công thành:
     ```json
     { "success": true, "data": { ... } }
     ```
   - Với `204 No Content` (`DELETE`), giữ `undefined` (không bọc body).
3. **`src/common/filters/all-exceptions.filter.ts`**:
   - Bắt mọi exception (`@Catch()`), log full stack trace cho lỗi `500` ở server nhưng chỉ trả message chung `"Internal server error"` cho client.
   - Trả JSON thống nhất `{ statusCode, message, path, method, timestamp }`.

---

## Bước 11: Tài liệu API với Swagger / OpenAPI

```bash
yarn add @nestjs/swagger
```

1. Trong `src/main.ts` (trước `await app.listen(port)`):
   ```ts
   const swaggerConfig = new DocumentBuilder()
     .setTitle('TaskFlow API')
     .setDescription('Tài liệu API cho dự án NestJS - TaskFlow')
     .setVersion('1.0')
     .addBearerAuth()
     .build();

   const documentFactory = () =>
     SwaggerModule.createDocument(app, swaggerConfig);

   SwaggerModule.setup('docs', app, documentFactory, {
     swaggerOptions: {
       persistAuthorization: true, // giữ token khi F5 trang /docs
     },
   });
   ```

2. Gắn `@ApiTags()`, `@ApiBearerAuth()`, `@ApiOperation()` trên Controller.
3. Gắn `@ApiProperty()` / `@ApiPropertyOptional()` trên Request DTO (`CreateTaskDto`, `GetTasksFilterDto`, ...).
4. Tạo Response DTO (`PaginationMetaDto`, `TaskResponseDto`, `TaskSingleResponseDto`, `PaginatedTasksResponseDto`, `AuthResponseDto`) rồi gắn `@ApiOkResponse({ type: ... })`.

Truy cập tài liệu tại: **`http://localhost:3000/docs`**.

---

## Bước 12: Kiểm thử: Unit Test & E2E Test

Dự án dùng **Jest** (`yarn test` và `yarn test:e2e`):

1. **Unit test (`src/tasks/tasks.service.spec.ts`)**:
   - Mock `PrismaService` bằng `jest.fn()` để test riêng logic `TasksService` (không cần Docker/DB).
   - Chạy: `yarn test src/tasks/tasks.service.spec.ts`.

2. **E2E test (`test/tasks.e2e-spec.ts`)**:
   - Import `AppModule` thật, override `PasswordHasher` với `{ logN: 10 }` cho chạy nhanh.
   - Gắn lại `ValidationPipe` giống `main.ts` (vì test không chạy `main.ts`).
   - Test bằng `Supertest`: `GET /tasks` không token (`401`) → `POST /auth/register` (`201`) → `POST /tasks` field lạ (`400`) → `POST /tasks` hợp lệ (`201`) → `GET /tasks` kiểm tra `{ success: true, data: { items, meta } }` (`200`) → `DELETE /tasks/:id` (`204`).
   - Chạy: `yarn test:e2e test/tasks.e2e-spec.ts`.

---

## Bước 13: Rate Limiting với `@nestjs/throttler`

```bash
yarn add @nestjs/throttler
```

1. Tạo **`src/common/rate-limit/rate-limit.module.ts`** (tách riêng để đặt **sau** `AuthenticationModule` trong `AppModule`):
   ```ts
   import { Module } from '@nestjs/common';
   import { APP_GUARD } from '@nestjs/core';
   import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';

   @Module({
     imports: [
       ThrottlerModule.forRoot({
         throttlers: [
           {
             ttl: 60_000, // 60 giây (ms)
             limit: 60,   // tối đa 60 request / phút
           },
         ],
       }),
     ],
     providers: [
       ThrottlerGuard,
       {
         provide: APP_GUARD,
         useExisting: ThrottlerGuard, // dễ override trong test
       },
     ],
   })
   export class RateLimitModule {}
   ```

2. Import `RateLimitModule` vào `src/app.module.ts` **sau** `AuthenticationModule`.

3. Siết chặt giới hạn ở `AuthController` (chống brute-force mật khẩu):
   ```ts
   @Throttle({ default: { limit: 5, ttl: 60_000 } })
   ```
   áp dụng cho `POST /auth/login` và `POST /auth/register`.

4. Kiểm chứng: gọi `POST /auth/login` liên tiếp 6 lần trong 1 phút → lần 1–5 trả `401`, lần 6 trả **`429 Too Many Requests`**.

---

## Phụ lục: Cấu trúc thư mục & các lưu ý quan trọng

### Cấu trúc thư mục hiện tại
```text
task-flow-be/
├── docker-compose.yml
├── prisma.config.ts
├── docs/
│   ├── prisma.md
│   └── nestjs-roadmap-step-by-step.md
├── src/
│   ├── main.ts
│   ├── app.module.ts
│   ├── config/                # env.schema.ts (Zod)
│   ├── prisma/                # contract.prisma, db.ts, prisma.service.ts, prisma.module.ts
│   ├── auth/                  # AuthModule, JwtAuthProvider, auth.types.ts, dto/
│   ├── tasks/                 # TasksModule, CRUD, pagination, dto/, *.spec.ts
│   └── common/
│       ├── dto/               # PaginationMetaDto
│       ├── filters/           # AllExceptionsFilter
│       ├── interceptors/      # LoggingInterceptor, TransformInterceptor
│       ├── rate-limit/        # RateLimitModule
│       └── utils/             # email.util.ts, string.util.ts
└── test/
    ├── app.e2e-spec.ts
    └── tasks.e2e-spec.ts
```

### Các lỗi thường gặp đã gặp trong quá trình làm
- **Sinh file `.js`, `.d.ts`, `.js.map` trong `src/`:** do chạy `tsc <file.ts>` lẻ thay vì `yarn build` hoặc `yarn tsc --noEmit`.
- **Quên `await` trước `this.tokens.issue(...)`:** spread một `Promise` sẽ làm mất `accessToken` và `expiresIn` trong response.
- **Lệch `item` vs `items` / `data` vs `items`:** luôn kiểm tra bằng E2E test để bắt sớm.
- **`DELETE` trả `200` thay vì `204`:** cần thêm `@HttpCode(HttpStatus.NO_CONTENT)`.
- **Global Guard của `AuthenticationModule` chặn cả `GET /`:** gắn `@Public()` cho route muốn mở công khai.

### Gợi ý bước tiếp theo (Production & Nâng cao)
- Health check (`/health`, `/ready`) với `@nestjs/terminus`.
- Viết `Dockerfile` multi-stage build chạy chung với Postgres trong `docker-compose.yml`.
- Refresh Token + `HttpOnly` Cookie.
- Phân quyền theo vai trò (RBAC) với `@nestjs/authorization`.
- Caching & shared Rate Limit storage bằng Redis.
