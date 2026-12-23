import { AuthenticationRegistry, JwtBearerProvider, JwtClaims, RegisterProviderOptions } from "@nestjs/authentication";
import { AuthUser } from "./auth.types";
import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class JwtAuthProvider extends JwtBearerProvider<AuthUser> {

    constructor(
        private readonly prisma: PrismaService,
        registry: AuthenticationRegistry,
    ) {
        super();
        registry.registerProvider(this, { order: 1 });
    }

    async validate({ sub }: JwtClaims): Promise<AuthUser | null> {
        const userID = Number(sub);
        if (!Number.isInteger(userID) || userID <= 0) {
            return null;
        }

        return this.prisma.orm.public.User
            .select('id', 'email', 'name')
            .first({ id: userID });
    }
}