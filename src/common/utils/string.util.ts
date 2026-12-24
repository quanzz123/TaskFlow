export function isUniqueViolation(error: unknown): boolean {
    if (!error || typeof error !== 'object') return false;
    const err = error as { code?: string };
    // P2002: Prisma unique constraint, 23505: PostgreSQL unique violation
    return err.code === 'P2002' || err.code === '23505';
}