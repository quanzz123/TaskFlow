import { IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength } from "class-validator";
import { TaskStatus } from "../task.model";
import { ApiProperty } from "@nestjs/swagger";

export class UpdateTaskDto {

    @ApiProperty({ example: 'nhiep vu update' })
    @IsString()
    @IsNotEmpty()
    @MaxLength(100)
    title: string;

    @ApiProperty({ example: 'noidung update' })
    @IsString()
    @IsOptional()
    @MaxLength(500)
    description?: string;

    @ApiProperty({
        enum: TaskStatus,
        example: TaskStatus.DONE,
        description: 'Trang thai task (DONE, IN_PROGRESS, TODO)'
    })
    @IsEnum(TaskStatus)
    @IsOptional()
    status?: TaskStatus;
}