import {
    CallHandler,
    ExecutionContext,
    Injectable,
    Logger,
    NestInterceptor,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { Observable, tap } from 'rxjs';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
    private readonly logger = new Logger('HTTP');

    intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
        const http = context.switchToHttp();
        const request = http.getRequest<Request>();
        const response = http.getResponse<Response>();

        const { method, originalUrl } = request;
        const startTime = Date.now();

        return next.handle().pipe(
            tap({
                next: () => {
                    const duration = Date.now() - startTime;
                    this.logger.log(
                        `${method} ${originalUrl} ${response.statusCode} - ${duration}ms`,
                    );
                },
                error: () => {
                    const duration = Date.now() - startTime;
                    this.logger.warn(
                        `${method} ${originalUrl} FAILED - ${duration}ms`,
                    );
                },
            }),
        );
    }
}