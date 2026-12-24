import { ApiProperty } from "@nestjs/swagger";
import { PaginationMetaDto } from "../../common/dto";

export class TaskResponseDto {

    @ApiProperty({ example: 1 })
    id: number;

    @ApiProperty({ example: 'hoc nestjs' })
    title: string;

    @ApiProperty({ example: 'mo ta ve viec hoc nestjs' })
    description: string;

    @ApiProperty({ example: 1 })
    userId: number;

    @ApiProperty({ example: '2022-01-01T00:00:00.000Z' })
    createdAt: Date;

    @ApiProperty({ example: '2022-01-01T00:00:00.000Z' })
    updatedAt: Date;

}

// bên trong task-response.dto.ts
export class PaginatedTasksDataDto {
    @ApiProperty({ type: [TaskResponseDto] })
    items: TaskResponseDto[];

    @ApiProperty({ type: PaginationMetaDto })
    meta: PaginationMetaDto;
}

export class PaginatedTasksResponseDto {
    @ApiProperty({ example: true })
    success: boolean;

    @ApiProperty({ type: PaginatedTasksDataDto })
    data: PaginatedTasksDataDto;
}

export class TaskSingleResponseDto {
    @ApiProperty({ example: true })
    success: boolean;

    @ApiProperty({ type: TaskResponseDto })
    data: TaskResponseDto
}