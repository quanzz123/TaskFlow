import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { TasksService } from './tasks.service';
import { CreateTaskDto, GetTasksFilterDto, UpdateTaskDto } from './dto';

@Controller('tasks')
export class TasksController {
    constructor(private readonly taskService: TasksService) { }

    @Get()
    findAll(@Query() filterDto: GetTasksFilterDto) {
        return this.taskService.findAll(filterDto);
    }

    @Get(':id')
    findOne(@Param('id', ParseIntPipe) id: number) {
        return this.taskService.fineOne(id);
    }

    @Post()
    create(@Body() createDto: CreateTaskDto) {
        return this.taskService.create(createDto);
    }

    @Patch(':id')
    update(@Param('id', ParseIntPipe) id: number,
        @Body() updateDto: UpdateTaskDto) {
        return this.taskService.update(id, updateDto);
    }

    @Delete(':id')
    delete(@Param('id', ParseIntPipe) id: number) {
        return this.taskService.remove(id);
    }
}
