import { ApiProperty } from "@nestjs/swagger";
import { IsEmail, IsOptional, IsString, MinLength } from "class-validator";

export class RegisterDto {

    @ApiProperty({
        description: 'email nguoi dung',
        example: 'admin123@gmail.com'
    })
    @IsEmail()
    email: string;

    @ApiProperty({
        description: 'mat khau',
        example: '12345678'
    })
    @IsString()
    @MinLength(8)
    password: string;

    @ApiProperty({
        description: 'ten nguoi dung',
        example: 'Admin'
    })
    @IsString()
    @IsOptional()
    name: string;
}