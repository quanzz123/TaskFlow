import { Body, Controller, Get, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { AuthService } from './auth.service';
import { CurrentUser, Public } from '@nestjs/authentication';
import { LoginDto, RegisterDto } from './dto';
import type { AuthUser } from './auth.types';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
    constructor(private readonly authService: AuthService) { }

    @Public()
    @Post('register')
    @ApiOperation({ summary: 'Dang ki tai khoan moi' })
    @Throttle({ default: { limit: 5, ttl: 60_000 } })
    register(@Body() dto: RegisterDto) {
        return this.authService.register(dto);
    }

    @Public()
    @Post('login')
    @HttpCode(HttpStatus.OK)
    @ApiOperation({ summary: 'Dang nhap tai khoan' })
    @Throttle({ default: { limit: 5, ttl: 60_000 } })
    login(@Body() dto: LoginDto) {
        return this.authService.login(dto);
    }

    @Get('me')
    @ApiBearerAuth() // bieu tuong o khoa, chua login chua dung duoc
    @ApiOperation({ summary: 'Lay thong tin nguoi dung hien tai' })
    getProfile(@CurrentUser() user: AuthUser) {
        return user;
    }
}
