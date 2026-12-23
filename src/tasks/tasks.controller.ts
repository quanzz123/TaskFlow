import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { TasksService } from './tasks.service';
import { CreateTaskDto, GetTasksFilterDto, UpdateTaskDto } from './dto';
import { CurrentUser } from '@nestjs/authentication';

@Controller('tasks')
export class TasksController {
    constructor(private readonly taskService: TasksService) { }

    @Get()
    findAll(
        @Query() filterDto: GetTasksFilterDto,
        @CurrentUser() userId: number,
    ) {
        return this.taskService.findAll(filterDto, userId);
    }

    @Get(':id')
    findOne(
        @Param('id', ParseIntPipe) id: number,
        @CurrentUser() userId: number
    ) {
        return this.taskService.fineOne(id, userId);
    }

    @Post()
    create(@Body() createDto: CreateTaskDto, @CurrentUser() userId: number) {
        return this.taskService.create(createDto, userId);
    }

    @Patch(':id')
    update(
        @Param('id', ParseIntPipe) id: number,
        @Body() updateDto: UpdateTaskDto,
        @CurrentUser() userId: number
    ) {
        return this.taskService.update(id, updateDto, userId);
    }

    @Delete(':id')
    delete(@Param('id', ParseIntPipe) id: number, @CurrentUser() userId: number) {
        return this.taskService.remove(id, userId);
    }
}
