import { IsEnum, isIn, IsIn, IsInt, IsOptional, IsString, Max, Min } from "class-validator";
import { TaskStatus } from "../task.model";
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from "@nestjs/swagger";

export const TASK_SORT_FILTER = [
    'createdAt',
    'updatedAt',
    'title',
    'status',
] as const;

export type TaskSortFilter = (typeof TASK_SORT_FILTER)[number];

export class GetTasksFilterDto {
    // Filtering
    @ApiPropertyOptional({
        description: 'tim kiem theo tieu de (khong phan biet hoa thuong)',
        example: 'nhiem vu hang ngay',
    })
    @IsString()
    @IsOptional()
    search?: string;

    @ApiPropertyOptional({
        description: 'Loc theo trang thai task, khong truyen thi lay tat ca (DONE, IN_PROGRESS, TODO)',
        enum: TaskStatus,
        example: TaskStatus.DONE,
    })
    @IsEnum(TaskStatus)
    @IsOptional()
    status?: TaskStatus;

    //pagination
    @ApiPropertyOptional({
        description: 'Số trang hiện tại',
        default: 1,
        minimum: 1,
        type: Number,
    })
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @IsOptional()
    page: number = 1;

    @ApiPropertyOptional({
        description: 'Số task mỗi trang',
        default: 10,
        minimum: 1,
        maximum: 100,
        type: Number,
    })
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(100) // chan client gui limit qua lon
    @IsOptional()
    limit: number = 10;

    //Sorting cho phep cac cot trong whitelist
    @ApiPropertyOptional({
        description: 'Cột muốn sắp xếp',
        enum: TASK_SORT_FILTER,
        default: 'createdAt',
    })
    @IsIn(TASK_SORT_FILTER)
    @IsOptional()
    sortBy: TaskSortFilter = 'createdAt';

    @ApiPropertyOptional({
        description: 'Thứ tự sắp xếp',
        enum: ['asc', 'desc'],
        default: 'desc',
    })
    @IsIn(['asc', 'desc'])
    @IsOptional()
    sortOrder: 'asc' | 'desc' = 'desc';

}

