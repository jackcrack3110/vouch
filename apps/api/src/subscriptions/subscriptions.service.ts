import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { createHmac } from 'crypto';
import Razorpay from 'razorpay';
import { prisma, type SubStatus } from '@vouch/database';

/**
 * Single PREMIUM plan via Razorpay Subscriptions. Unlocks: unlimited likes,
 * see-who-liked-you, advanced filters. Webhook drives the source of truth.
 */
@Injectable()
export class SubscriptionsService {
  private readonly logger = new Logger(SubscriptionsService.name);
  private readonly rzp: Razorpay | null;

  constructor() {
    const key_id = process.env.RAZORPAY_KEY_ID;
    const key_secret = process.env.RAZORPAY_KEY_SECRET;
    this.rzp = key_id && key_secret ? new Razorpay({ key_id, key_secret }) : null;
  }

  async isPremium(userId: string): Promise<boolean> {
    const sub = await prisma.subscription.findUnique({ where: { userId } });
    if (!sub || sub.plan !== 'PREMIUM' || sub.status !== 'ACTIVE') return false;
    if (sub.currentPeriodEnd && sub.currentPeriodEnd < new Date()) return false;
    return true;
  }

  async status(userId: string) {
    const sub = await prisma.subscription.findUnique({ where: { userId } });
    return {
      plan: sub?.plan ?? 'FREE',
      status: sub?.status ?? 'ACTIVE',
      currentPeriodEnd: sub?.currentPeriodEnd ?? null,
      isPremium: await this.isPremium(userId),
    };
  }

  /** Create a Razorpay subscription the client completes via the returned URL. */
  async createCheckout(userId: string) {
    const planId = process.env.RAZORPAY_PLAN_ID;
    if (!this.rzp || !planId) throw new BadRequestException('Payments are not configured');

    const sub = await this.rzp.subscriptions.create({
      plan_id: planId,
      total_count: 12,
      customer_notify: 1,
      notes: { userId },
    });

    await prisma.subscription.upsert({
      where: { userId },
      create: {
        userId,
        provider: 'razorpay',
        providerSubId: sub.id,
        plan: 'FREE',
        status: 'PAST_DUE',
      },
      update: { providerSubId: sub.id, status: 'PAST_DUE' },
    });

    return {
      subscriptionId: sub.id,
      shortUrl: (sub as unknown as { short_url?: string }).short_url ?? null,
      keyId: process.env.RAZORPAY_KEY_ID,
    };
  }

  verifyWebhook(rawBody: Buffer, signature: string | undefined): boolean {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!secret || !signature) return false;
    const expected = createHmac('sha256', secret).update(rawBody).digest('hex');
    return expected === signature;
  }

  /** Apply a verified webhook event to the user's subscription. */
  async handleEvent(event: {
    event: string;
    payload?: {
      subscription?: {
        entity?: { id?: string; current_end?: number; notes?: { userId?: string } };
      };
    };
  }) {
    const entity = event.payload?.subscription?.entity;
    if (!entity?.id) return;

    const statusByEvent: Record<string, SubStatus> = {
      'subscription.activated': 'ACTIVE',
      'subscription.charged': 'ACTIVE',
      'subscription.cancelled': 'CANCELLED',
      'subscription.halted': 'PAST_DUE',
      'subscription.completed': 'EXPIRED',
    };
    const status = statusByEvent[event.event];
    if (!status) return;

    const existing = await prisma.subscription.findFirst({ where: { providerSubId: entity.id } });
    const userId = existing?.userId ?? entity.notes?.userId;
    if (!userId) {
      this.logger.warn(`Webhook ${event.event} for ${entity.id} had no resolvable user`);
      return;
    }

    await prisma.subscription.upsert({
      where: { userId },
      create: {
        userId,
        provider: 'razorpay',
        providerSubId: entity.id,
        plan: status === 'ACTIVE' ? 'PREMIUM' : 'FREE',
        status,
        currentPeriodEnd: entity.current_end ? new Date(entity.current_end * 1000) : null,
      },
      update: {
        plan: status === 'ACTIVE' ? 'PREMIUM' : 'FREE',
        status,
        currentPeriodEnd: entity.current_end ? new Date(entity.current_end * 1000) : null,
      },
    });
  }
}
