import { prisma } from '@app/db.server';
import { redis } from '@app/redis.server';
import {
  FullOffer,
  FullOfferSchema,
  OfferStylesSchema,
  OfferWithLinkSchema,
  PageOfferSchema,
} from '@typing/offer';
import shadesOf from 'tailwind-shades';
import { generateCssPoperties } from 'utilities';

export async function getOfferById(id: number, sessionId: string) {
  const offer = await prisma.offer.findFirst({
    where: { id, sessionId },
    include: { link: true },
  });

  const parsed = OfferWithLinkSchema.safeParse(offer);
  return parsed.success ? parsed.data : null;
}

export async function getOfferByShortcode(code: string) {
  const offerId = await redis.hGet(`offer:${code}`, 'id');
  const cachedOffer = await redis.hGet(`offer:${offerId}`, 'data');

  if (offerId && cachedOffer) {
    const parsed = PageOfferSchema.safeParse(JSON.parse(cachedOffer));
    return parsed.success ? parsed.data : null;
  }

  const linkWithOffer = await prisma
    .$extends({
      result: {
        offer: {
          cssProperties: {
            needs: { styles: true },
            compute(offer) {
              const styles = OfferStylesSchema.parse(offer.styles);
              return generateCssPoperties(shadesOf(styles.pageAccentColor));
            },
          },
        },
      },
    })
    .link.findUnique({
      where: { shortCode: code },
      include: { offer: true },
    });

  if (!linkWithOffer?.offer) return null;

  const { offer, ...link } = linkWithOffer;
  let rawOffer: Record<string, unknown> | null = null;

  if (offer.bypassBrokenStatus) {
    rawOffer = offer.status !== 'DISABLED' ? offer : null;
  } else {
    rawOffer = offer.status === 'ACTIVE' ? offer : null;
  }

  const parsed = PageOfferSchema.safeParse({ ...rawOffer, link });
  const full = FullOfferSchema.parse({ ...rawOffer, link });

  if (parsed.success) {
    await cacheOffer(full);
    return parsed.data;
  }

  return null;
}

export async function cacheOffer(offer: FullOffer) {
  if (offer.link) {
    await redis.hSet(`offer:${offer.link.shortCode}`, 'id', offer.id);
    await redis.expire(`offer:${offer.link.shortCode}`, 3600);
  }
  await redis.hSet(`offer:${offer.id}`, 'data', JSON.stringify(offer));
  await redis.expire(`offer:${offer.id}`, 3600);
}
