import { BadRequestException, Injectable } from '@nestjs/common';
import { prisma } from '@vouch/database';
import { SubscriptionsService } from '../subscriptions/subscriptions.service';

/** Convert a preferred age range into a date-of-birth window. */
function dobWindow(ageMin: number, ageMax: number, now = new Date()) {
  const dobMax = new Date(now.getFullYear() - ageMin, now.getMonth(), now.getDate());
  const dobMin = new Date(now.getFullYear() - ageMax - 1, now.getMonth(), now.getDate() + 1);
  return { dobMin, dobMax };
}

@Injectable()
export class DiscoveryService {
  constructor(private readonly subs: SubscriptionsService) {}

  /**
   * Candidate feed honoring mutual gender preference, age window, optional
   * religion/community/language filters, excluding self/already-swiped/blocked.
   * Ranking: verified users first (L2 boost), then most recent. Trust-based
   * ranking (visibilityModifier) is layered in once the reputation engine ships.
   */
  async feed(userId: string) {
    const me = await prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { profile: true, preference: true },
    });
    if (!me.profile || !me.preference) {
      throw new BadRequestException('Complete your profile and preferences first');
    }

    const { profile, preference } = me;
    const { dobMin, dobMax } = dobWindow(preference.ageMin, preference.ageMax);

    const [swiped, blocks] = await Promise.all([
      prisma.swipe.findMany({ where: { actorId: userId }, select: { targetId: true } }),
      prisma.block.findMany({
        where: { OR: [{ blockerId: userId }, { blockedId: userId }] },
        select: { blockerId: true, blockedId: true },
      }),
    ]);

    const exclude = new Set<string>([userId]);
    swiped.forEach((s) => exclude.add(s.targetId));
    blocks.forEach((b) => {
      exclude.add(b.blockerId);
      exclude.add(b.blockedId);
    });

    // Advanced filters (religion/community/language) are a PREMIUM feature.
    const premium = await this.subs.isPremium(userId);
    const optional = (vals: string[], field: 'religion' | 'community') =>
      premium && vals.length ? { [field]: { in: vals } } : {};

    const candidates = await prisma.user.findMany({
      where: {
        id: { notIn: [...exclude] },
        status: 'ACTIVE',
        photos: { some: {} },
        profile: {
          is: {
            gender: preference.genderPref,
            dob: { gte: dobMin, lte: dobMax },
            ...optional(preference.religionFilter, 'religion'),
            ...optional(preference.communityFilter, 'community'),
            ...(premium && preference.languageFilter.length
              ? { languages: { hasSome: preference.languageFilter } }
              : {}),
          },
        },
        // mutual: they must want my gender
        preference: { is: { genderPref: profile.gender } },
      },
      select: {
        id: true,
        createdAt: true,
        highestVerification: true,
        profile: {
          select: { displayName: true, dob: true, bio: true, city: true, intent: true },
        },
        photos: { orderBy: { position: 'asc' }, select: { url: true, position: true } },
        prompts: { orderBy: { position: 'asc' }, select: { promptKey: true, answer: true } },
        trustScore: {
          select: { displayState: true, positiveBadges: true, visibilityModifier: true },
        },
      },
      orderBy: [{ highestVerification: 'desc' }, { createdAt: 'desc' }],
      take: 50,
    });

    // Rank: verified first, then by trust visibility modifier, then recency.
    const ranked = candidates
      .map((c) => ({ c, vis: c.trustScore?.visibilityModifier ?? 1 }))
      .sort((a, b) => {
        const av = a.c.highestVerification !== 'L1_PHONE' ? 1 : 0;
        const bv = b.c.highestVerification !== 'L1_PHONE' ? 1 : 0;
        if (av !== bv) return bv - av;
        if (a.vis !== b.vis) return b.vis - a.vis;
        return b.c.createdAt.getTime() - a.c.createdAt.getTime();
      })
      .slice(0, 20);

    return ranked.map(({ c }) => ({
      id: c.id,
      displayName: c.profile?.displayName ?? '',
      city: c.profile?.city ?? null,
      bio: c.profile?.bio ?? null,
      intent: c.profile?.intent ?? null,
      verified: c.highestVerification !== 'L1_PHONE',
      photos: c.photos.map((p) => p.url),
      prompts: c.prompts,
      // negative signals never surface; only the public display state + badges
      trust: {
        displayState: c.trustScore?.displayState ?? 'BUILDING',
        badges: c.trustScore?.positiveBadges ?? [],
      },
    }));
  }
}
