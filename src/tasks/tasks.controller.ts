import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { TasksService } from './tasks.service';
import { CreateTaskDto, GetTasksFilterDto, UpdateTaskDto } from './dto';
import { CurrentUser } from '@nestjs/authentication';
import type { AuthUser } from '../auth/auth.types';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('Tasks')
@ApiBearerAuth() // ap dung cho tat ca cac endpoint trong controller nay
@Controller('tasks')
export class TasksController {
    constructor(private readonly taskService: TasksService) { }

    @Get()
    @ApiOperation({ summary: 'lay danh sach ta ca cac task cua nguoi dang dang nhap' })
    findAll(
        @Query() filterDto: GetTasksFilterDto,
        @CurrentUser() user: AuthUser,
    ) {
        return this.taskService.findAll(filterDto, user.id);
    }

    @Get(':id')
    @ApiOperation({ summary: 'lay chi tiết 1 task cua nguoi dang dang nhap' })
    findOne(
        @Param('id', ParseIntPipe) id: number,
        @CurrentUser() user: AuthUser,
    ) {
        return this.taskService.fineOne(id, user.id);
    }

    @Post()
    @ApiOperation({ summary: 'tao 1 task cua nguoi dang dang nhap' })
    create(@Body() createDto: CreateTaskDto, @CurrentUser() user: AuthUser) {
        return this.taskService.create(createDto, user.id);
    }

    @Patch(':id')
    @ApiOperation({ summary: 'update 1 task cua nguoi dang dang nhap' })
    update(
        @Param('id', ParseIntPipe) id: number,
        @Body() updateDto: UpdateTaskDto,
        @CurrentUser() user: AuthUser,
    ) {
        return this.taskService.update(id, updateDto, user.id);
    }

    @Delete(':id')
    @ApiOperation({ summary: 'xoa 1 task cua nguoi dang dang nhap' })
    delete(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthUser) {
        return this.taskService.remove(id, user.id);
    }
}
