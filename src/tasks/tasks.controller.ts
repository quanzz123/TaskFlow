import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { TasksService } from './tasks.service';
import { CreateTaskDto, GetTasksFilterDto, PaginatedTasksResponseDto, TaskResponseDto, TaskSingleResponseDto, UpdateTaskDto } from './dto';
import { CurrentUser } from '@nestjs/authentication';
import type { AuthUser } from '../auth/auth.types';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiProperty, ApiTags } from '@nestjs/swagger';

@ApiTags('Tasks')
@ApiBearerAuth() // ap dung cho tat ca cac endpoint trong controller nay
@Controller('tasks')
export class TasksController {
    constructor(private readonly taskService: TasksService) { }

    @Get()
    @ApiOperation({ summary: 'lay danh sach ta ca cac task cua nguoi dang dang nhap' })
    @ApiOkResponse({ type: PaginatedTasksResponseDto })
    findAll(
        @Query() filterDto: GetTasksFilterDto,
        @CurrentUser() user: AuthUser,
    ) {
        return this.taskService.findAll(filterDto, user.id);
    }

    @Get(':id')
    @ApiOperation({ summary: 'lay chi tiết 1 task cua nguoi dang dang nhap' })
    @ApiOkResponse({ type: TaskSingleResponseDto })
    findOne(
        @Param('id', ParseIntPipe) id: number,
        @CurrentUser() user: AuthUser,
    ) {
        return this.taskService.findOne(id, user.id);
    }

    @Post()
    @ApiOperation({ summary: 'tao 1 task cua nguoi dang dang nhap' })
    @ApiOkResponse({ type: TaskSingleResponseDto })
    create(@Body() createDto: CreateTaskDto, @CurrentUser() user: AuthUser) {
        return this.taskService.create(createDto, user.id);
    }

    @Patch(':id')
    @ApiOperation({ summary: 'update 1 task cua nguoi dang dang nhap' })
    @ApiOkResponse({ type: TaskSingleResponseDto })
    update(
        @Param('id', ParseIntPipe) id: number,
        @Body() updateDto: UpdateTaskDto,
        @CurrentUser() user: AuthUser,
    ) {
        return this.taskService.update(id, updateDto, user.id);
    }

    @Delete(':id')
    @ApiOperation({ summary: 'xoa 1 task cua nguoi dang dang nhap' })
    @HttpCode(HttpStatus.NO_CONTENT)
    delete(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthUser) {
        return this.taskService.remove(id, user.id);
    }
}
