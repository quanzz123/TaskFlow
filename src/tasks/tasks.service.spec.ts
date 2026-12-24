import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service';
import { TasksService } from './tasks.service';

describe('TasksService', () => {
    let service: TasksService;

    const mockTaskQuery = {
        first: jest.fn(),
        create: jest.fn(),
        where: jest.fn(),
    };

    const mockPrisma = {
        orm: {
            public: {
                Task: mockTaskQuery,
            },
        },
    };

    beforeEach(async () => {
        jest.clearAllMocks();

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                TasksService,
                { provide: PrismaService, useValue: mockPrisma },
            ],
        }).compile();

        service = module.get<TasksService>(TasksService);
    });

    describe('findOne', () => {
        it('trả về task khi tìm thấy đúng id và userId', async () => {
            const fakeTask = { id: 1, title: 'Học Jest', userId: 10 };
            mockTaskQuery.first.mockResolvedValue(fakeTask);

            const result = await service.findOne(1, 10);

            expect(result).toEqual(fakeTask);
            expect(mockTaskQuery.first).toHaveBeenCalledWith({ id: 1, userId: 10 });
        });

        it('ném NotFoundException khi không tìm thấy task', async () => {
            mockTaskQuery.first.mockResolvedValue(null);

            await expect(service.findOne(999, 10)).rejects.toThrow(NotFoundException);
        });
    });

    describe('create', () => {
        it('gọi prisma create kèm userId', async () => {
            const dto = { title: 'Viết unit test', description: 'Dùng Jest' };
            const created = { id: 1, ...dto, status: 'TODO', userId: 10 };
            mockTaskQuery.create.mockResolvedValue(created);

            const result = await service.create(dto, 10);

            expect(result).toEqual(created);
            expect(mockTaskQuery.create).toHaveBeenCalledWith({
                title: dto.title,
                description: dto.description,
                userId: 10,
            });
        });
    });

    describe('remove', () => {
        it('ném NotFoundException khi xóa task không tồn tại', async () => {
            mockTaskQuery.where.mockReturnValue({
                deleteFirst: jest.fn().mockResolvedValue(null),
            });

            await expect(service.remove(999, 10)).rejects.toThrow(NotFoundException);
        });
    });
});