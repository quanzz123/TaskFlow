import { ApiProperty } from "@nestjs/swagger";
import { IsNotEmpty, isNotEmpty, IsOptional, IsString, isString, maxLength, MaxLength } from "class-validator";

export class CreateTaskDto {
    @ApiProperty({ example: 'nhiem vu hang ngay' })
    @IsString()
    @IsNotEmpty()
    @MaxLength(100)
    title: string;

    @ApiProperty({ example: 'mo ta chi tiet cua nhiem vu' })
    @IsString()
    @IsOptional()
    @MaxLength(500)
    description?: string;
}