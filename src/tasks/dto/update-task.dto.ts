import { IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength } from "class-validator";
import { TaskStatus } from "../task.model";

export class UpdateTaskDto {
    @IsString()
    @IsNotEmpty()
    @MaxLength(100)
    title: string;

    @IsString()
    @IsOptional()
    @MaxLength(500)
    description?: string;

    @IsEnum(TaskStatus)
    @IsOptional()
    status?: TaskStatus;
}