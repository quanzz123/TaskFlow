import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { db } from './db';

@Injectable()
export class PrismaService implements OnModuleDestroy {
    readonly orm = db.orm;
    readonly sql = db.sql;
    readonly raw = db.raw;
    readonly transaction = db.transaction.bind(db);

    async onModuleDestroy() {
        await db.close();
    }
}