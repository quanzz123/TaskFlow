import { ApiProperty } from "@nestjs/swagger";
import { IsEmail, IsString, MinLength } from "class-validator";

export class LoginDto {

    @ApiProperty({
        description: 'email dang nhap',
        example: 'admin123@gmail.com'
    })
    @IsEmail()
    email: string;

    @ApiProperty({
        description: 'mat khau',
        example: '12345678'
    })
    @IsString()
    @MinLength(1)
    password: string
}