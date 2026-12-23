import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtAuthProvider } from './jwt-auth.provider';

@Module({
  controllers: [AuthController],
  providers: [AuthService, JwtAuthProvider]
})
export class AuthModule { }
