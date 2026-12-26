import "dotenv/config";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../../../generated/prisma/client";

const globalForTests = globalThis as unknown as { __testPrisma?: PrismaClient };

function createTestPrisma() {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
        throw new Error("DATABASE_URL is required for auth integration tests");
    }
    const pool = new Pool({
        connectionString,
        max: 2,
        idleTimeoutMillis: 10_000,
        connectionTimeoutMillis: 10_000,
    });
    const adapter = new PrismaPg(pool);
    return new PrismaClient({ adapter });
}

export const prisma = globalForTests.__testPrisma ?? createTestPrisma();
globalForTests.__testPrisma = prisma;

export async function createTestUser(data: {
    name: string;
    email: string;
    user_name?: string;
    role?: "user" | "admin" | "contributor";
    image?: string | null;
}) {
    return prisma.user.create({
        data: {
            name: data.name,
            email: data.email,
            user_name: data.user_name ?? data.email.split("@")[0],
            role: data.role ?? "user",
            image: data.image ?? null,
        },
        select: {
            id: true,
            name: true,
            email: true,
            role: true,
            user_name: true,
            image: true,
        },
    });
}

export async function deleteTestUsers(ids: number[]) {
    if (ids.length === 0) return;
    await prisma.user.deleteMany({ where: { id: { in: ids } } });
}

export async function disconnectTestPrisma() {
    await prisma.$disconnect();
}
