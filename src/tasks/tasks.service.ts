import { Injectable, NotFoundException } from '@nestjs/common';
import { Task, TaskStatus } from './task.model';
import { CreateTaskDto, GetTasksFilterDto, UpdateTaskDto } from './dto';
import ta from 'zod/v4/locales/ta.js';
import { threadCpuUsage, title } from 'process';
import { date } from 'zod';

@Injectable()
export class TasksService {
    private tasks: Task[] = [];
    private nextId = 1;

    findAll(filterDto: GetTasksFilterDto): Task[] {
        const { search, status } = filterDto;
        let result = this.tasks;

        if (status) {
            result = result.filter((task) => task.status === status);
        }

        if (search) {
            const keyword = search.toLowerCase();
            result = result.filter((
                task) =>
                task.title.toLocaleLowerCase().includes(keyword) ||
                task.description?.toLocaleLowerCase().includes(keyword),

            );
        }
        return result;
    }

    fineOne(id: number): Task {

        const task = this.tasks.find((item) => item.id === id);
        if (!task) {
            throw new NotFoundException(`Task with ID ${id} not found`);
        }
        return task;
    }

    create(createDto: CreateTaskDto): Task {

        const task: Task = {
            id: this.nextId++,
            title: createDto.title,
            description: createDto.description,
            status: TaskStatus.TODO,
            createdAt: new Date()

        }

        this.tasks.push(task);
        return task;

    }

    update(id: number, updateDto: UpdateTaskDto): Task {

        const task = this.fineOne(id);

        if (updateDto.title !== undefined) task.title = updateDto.title;
        if (updateDto.description !== undefined) task.description = updateDto.description;
        if (updateDto.status !== undefined) task.status = updateDto.status;

        return task;
    }

    remove(id: number): void {

        const index = this.tasks.findIndex((item) => item.id === id);
        if (index === -1) {
            throw new NotFoundException(`Task with ID ${id} not found`);

        }
        this.tasks.splice(index, 1);

    }
}
