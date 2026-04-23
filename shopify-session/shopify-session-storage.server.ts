import type { Session } from '@shopify/shopify-api';
import { PrismaSessionStorage } from '@shopify/shopify-app-session-storage-prisma';

import { prisma } from './db.server';

class RaceConditionSafeSessionStorage {
  private prismaStorage: PrismaSessionStorage<typeof prisma>;

  constructor(prismaClient: typeof prisma) {
    this.prismaStorage = new PrismaSessionStorage(prismaClient);
  }

  async storeSession(session: Session): Promise<boolean> {
    try {
      return await this.prismaStorage.storeSession(session);
    } catch (error) {
      if (
        error &&
        typeof error === 'object' &&
        'code' in error &&
        error.code === 'P2002'
      ) {
        console.log('[session-storage] Concurrent request already stored session', {
          sessionId: session.id,
        });
        return true;
      }
      throw error;
    }
  }

  async loadSession(id: string): Promise<Session | undefined> {
    return this.prismaStorage.loadSession(id);
  }

  async deleteSession(id: string): Promise<boolean> {
    return this.prismaStorage.deleteSession(id);
  }

  async deleteSessions(ids: string[]): Promise<boolean> {
    return this.prismaStorage.deleteSessions(ids);
  }

  async findSessionsByShop(shop: string): Promise<Session[]> {
    return this.prismaStorage.findSessionsByShop(shop);
  }
}

export const shopifySessionStorage = new RaceConditionSafeSessionStorage(prisma);
