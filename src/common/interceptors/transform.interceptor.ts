import {
    CallHandler,
    ExecutionContext,
    Injectable,
    NestInterceptor,
} from '@nestjs/common';
import { Observable, map } from 'rxjs';

export interface ApiResponse<T> {
    success: true;
    data: T;
}

@Injectable()
export class TransformInterceptor<T>
    implements NestInterceptor<T, ApiResponse<T> | undefined> {
    intercept(
        context: ExecutionContext,
        next: CallHandler<T>,
    ): Observable<ApiResponse<T> | undefined> {
        const statusCode = context
            .switchToHttp()
            .getResponse<{ statusCode: number }>().statusCode;

        return next.handle().pipe(
            map((data) => {
                // Với 204 No Content (DELETE), không bọc body
                if (statusCode === 204 || data === undefined) {
                    return undefined;
                }

                return {
                    success: true,
                    data,
                };
            }),
        );
    }
}