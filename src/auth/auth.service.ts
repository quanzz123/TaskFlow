import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PasswordHasher, TokenService } from '@nestjs/authentication';
import { LoginDto, RegisterDto } from './dto';
import { isUniqueViolation, normalizeEmail } from '../common/utils';

@Injectable()
export class AuthService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly passwordHasher: PasswordHasher,
        private readonly tokens: TokenService,
    ) { }


    async register(dto: RegisterDto) {

        const email = normalizeEmail(dto.email);
        const name = dto.name.trim();

        const exitsting = await this.prisma.orm.public.User
            .select('id')
            .first({ email });

        if (exitsting) {
            throw new ConflictException('Email da duoc su dung');
        }


        const passwordHash = await this.passwordHasher.hash(dto.password);

        let user: {
            id: string | number;
            email: string;
            name: string | null;
            createdAt: Date;
        };

        try {

            user = await this.prisma.orm.public.User
                .select('id', 'email', 'name', 'createdAt')
                .create({
                    email,
                    passwordHash,
                    name
                });
        } catch (error) {
            // chan race condition nếu 2 req cùng email chạy song song
            if (isUniqueViolation(error)) {
                throw new ConflictException('Email đã được sử dụng');
            }
            throw error;
        }

        const token = await this.tokens.issue(String(user.id), {
            method: 'password',
        });

        return { ...token, user };


    }

    async login(dto: LoginDto) {
        const email = normalizeEmail(dto.email);

        const user = await this.prisma.orm.public.User
            .select('id', 'email', 'name', 'passwordHash')
            .first({ email });

        // luon verify ke ca khi emal khon ton tai tranh lo emai
        const isvalid = await this.passwordHasher.verify(dto.password, user?.passwordHash);

        if (!isvalid || !user) {
            throw new UnauthorizedException('Email hoặc mật khẩu không đúng');
        }

        const token = await this.tokens.issue(String(user.id), {
            method: 'password',
        });

        return {
            ...token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email
            },
        };

    }
}
