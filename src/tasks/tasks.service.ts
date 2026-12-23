import { Injectable, NotFoundException } from '@nestjs/common';
import { Task, TaskStatus } from './task.model';
import { CreateTaskDto, GetTasksFilterDto, UpdateTaskDto } from './dto';
import ta from 'zod/v4/locales/ta.js';
import { threadCpuUsage, title } from 'process';
import { date } from 'zod';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class TasksService {
    constructor(private readonly prisma: PrismaService) { }

    findAll(filterDto: GetTasksFilterDto, userId: number) {
        const { search, status } = filterDto;
        let query = this.prisma.orm.public.Task.where((t) => t.userId.eq(userId));

        if (status) {
            query = query.where((t) => t.status.eq(status));
        }

        if (search) {
            query = query.where((t) => t.title.ilike(`%${search}%`));
        }

        return query.orderBy((t) => t.createdAt.desc()).all();
    }

    async fineOne(id: number, userId: number) {

        const task = await this.prisma.orm.public.Task.first({ id, userId });
        if (!task) {
            throw new NotFoundException(`Task with ID ${id} not found`);
        }
        return task;
    }

    async create(createDto: CreateTaskDto, userId: number) {

        return this.prisma.orm.public.Task.create({
            title: createDto.title,
            description: createDto.description,
            userId,
        });

    }

    async update(id: number, updateDto: UpdateTaskDto, userId: number) {

        const updatedTask = await this.prisma.orm.public.Task
            .where({ id, userId }).updateFirst(updateDto);
        if (!updatedTask) {
            throw new NotFoundException(`Task with ID ${id} not found`);
        }

        return updatedTask;
    }

    async remove(id: number, userId: number) {

        const deletedTask = await this.prisma.orm.public.Task
            .where({ id, userId })
            .deleteFirst();

        if (!deletedTask) {
            throw new NotFoundException(`Task with ID ${id} not found`);

        }


    }
}
