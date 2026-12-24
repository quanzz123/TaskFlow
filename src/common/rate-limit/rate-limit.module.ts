import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';

@Module({
    imports: [
        ThrottlerModule.forRoot({
            throttlers: [
                {
                    // mặc định toàn app: tối đa 60 request / 60 giây (ttl tính bằng ms)
                    ttl: 60_000,
                    limit: 60,
                },
            ],
        }),
    ],
    providers: [
        ThrottlerGuard,
        {
            provide: APP_GUARD,
            useExisting: ThrottlerGuard, // dùng useExisting để sau này dễ override trong test
        },
    ],
})
export class RateLimitModule { }