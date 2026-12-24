import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PasswordHasher } from '@nestjs/authentication';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';

describe('Auth & Tasks (e2e)', () => {
    let app: INestApplication<App>;
    let accessToken: string;
    let createdTaskId: number;

    const testEmail = `e2e_${Date.now()}@example.com`;
    const testPassword = 'password123';

    beforeAll(async () => {
        const moduleFixture: TestingModule = await Test.createTestingModule({
            imports: [AppModule],
        })
            .overrideProvider(PasswordHasher)
            .useValue(new PasswordHasher({ logN: 10 }))
            .compile();

        app = moduleFixture.createNestApplication();
        app.useGlobalPipes(
            new ValidationPipe({
                whitelist: true,
                forbidNonWhitelisted: true,
                transform: true,
            }),
        );
        await app.init();
    });

    afterAll(async () => {
        await app.close();
    });

    it('GET /tasks không có token trả về 401', () => {
        return request(app.getHttpServer()).get('/tasks').expect(401);
    });

    it('POST /auth/register tạo tài khoản và trả accessToken', async () => {
        const res = await request(app.getHttpServer())
            .post('/auth/register')
            .send({
                email: testEmail,
                password: testPassword,
                name: 'E2E User',
            })
            .expect(201);

        expect(res.body.success).toBe(true);
        expect(res.body.data.accessToken).toBeDefined();
        accessToken = res.body.data.accessToken;
    });

    it('POST /tasks với field lạ bị ValidationPipe chặn 400', () => {
        return request(app.getHttpServer())
            .post('/tasks')
            .set('Authorization', `Bearer ${accessToken}`)
            .send({ title: 'Test', extraField: 'hack' })
            .expect(400);
    });

    it('POST /tasks hợp lệ trả về 201 và lưu vào DB', async () => {
        const res = await request(app.getHttpServer())
            .post('/tasks')
            .set('Authorization', `Bearer ${accessToken}`)
            .send({ title: 'E2E Task', description: 'Created by Supertest' })
            .expect(201);

        expect(res.body.success).toBe(true);
        expect(res.body.data.title).toBe('E2E Task');
        createdTaskId = res.body.data.id;
    });

    it('GET /tasks trả về đúng format { success, data: { items, meta } }', async () => {
        const res = await request(app.getHttpServer())
            .get('/tasks?limit=10&page=1')
            .set('Authorization', `Bearer ${accessToken}`)
            .expect(200);

        expect(res.body.success).toBe(true);
        expect(Array.isArray(res.body.data.items)).toBe(true);
        expect(res.body.data.meta.total).toBeGreaterThanOrEqual(1);
    });

    it('DELETE /tasks/:id xóa task vừa tạo', () => {
        return request(app.getHttpServer())
            .delete(`/tasks/${createdTaskId}`)
            .set('Authorization', `Bearer ${accessToken}`)
            .expect(204);
    });
});