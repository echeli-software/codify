import type { Prisma } from '@prisma/client';

/**
 * `SELECT … FOR UPDATE` on the user's row: serializes one user's balance /
 * reward writes. Lock order across the app is User → PetWallet: take this
 * first in any transaction that also locks the pet wallet (reward grants,
 * lesson completion, pet adoption), so two paths can never deadlock.
 */
export async function lockUserRow(
  tx: Prisma.TransactionClient,
  userId: string,
): Promise<void> {
  await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId} FOR UPDATE`;
}
