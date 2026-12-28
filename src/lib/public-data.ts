import { prisma } from "@/lib/prisma";
import {
  getNearestSlotLabelsForMasters,
  getUpcomingSlotsForMaster,
  type DaySlots,
} from "@/lib/scheduling/slots";

export interface PublicServiceCategory {
  id: string;
  slug: string;
  name: string;
  description: string | null;
}

export interface PublicService {
  id: string;
  slug: string;
  categorySlug: string;
  categoryName: string;
  name: string;
  shortDescription: string;
  fullDescription: string;
  durationMinutes: number;
  priceRub: number;
  priceFrom: boolean;
  isPopular: boolean;
  tag: string | null;
  masterIds: string[];
  masterSlugs: string[];
}

export interface PublicPortfolioItem {
  id: string;
  title: string;
  caption: string | null;
  imageUrl: string;
  serviceTag: string | null;
  sessions: string | null;
}

export interface PublicMasterCard {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  grade: string;
  experienceYears: number;
  rating: number;
  reviewsCount: number;
  nextSlotLabel: string;
  photoUrl: string;
  specializations: string[];
  serviceSlugs: string[];
}

export interface PublicReview {
  id: string;
  masterSlug: string;
  masterName: string;
  authorName: string;
  serviceName: string | null;
  rating: number;
  dateLabel: string;
  comment: string;
  clinicReply: string | null;
}

export interface PublicMasterDetail extends PublicMasterCard {
  bio: string;
  approach: string;
  education: string[];
  portfolio: PublicPortfolioItem[];
  services: PublicService[];
  reviews: PublicReview[];
  upcomingDays: DaySlots[];
}

function formatReviewDate(date: Date): string {
  return new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export async function getPublicServicesData(): Promise<{
  categories: PublicServiceCategory[];
  services: PublicService[];
}> {
  const [categories, services] = await Promise.all([
    prisma.serviceCategory.findMany({
      orderBy: { sortOrder: "asc" },
      select: { id: true, slug: true, name: true, description: true },
    }),
    prisma.service.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: {
        category: { select: { slug: true, name: true } },
        masters: {
          where: { master: { isActive: true } },
          include: {
            master: { select: { id: true, slug: true } },
          },
        },
      },
    }),
  ]);

  return {
    categories,
    services: services.map((s) => ({
      id: s.id,
      slug: s.slug,
      categorySlug: s.category.slug,
      categoryName: s.category.name,
      name: s.name,
      shortDescription: s.shortDescription,
      fullDescription: s.fullDescription,
      durationMinutes: s.durationMinutes,
      priceRub: Math.round(s.priceCents / 100),
      priceFrom: s.priceFrom,
      isPopular: s.isPopular,
      tag: s.tag,
      masterIds: s.masters.map((ms) => ms.master.id),
      masterSlugs: s.masters.map((ms) => ms.master.slug),
    })),
  };
}

export async function getPublicMastersData(): Promise<PublicMasterCard[]> {
  const masters = await prisma.master.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: {
      services: {
        where: { service: { isActive: true } },
        include: { service: { select: { slug: true } } },
      },
      reviews: {
        where: { isPublished: true },
        select: { rating: true },
      },
    },
  });

  const slotLabels = await getNearestSlotLabelsForMasters(
    masters.map((m) => m.id),
    45,
    7
  );

  return masters.map((m) => {
    const reviewsCount = m.reviews.length;
    const rating =
      reviewsCount > 0
        ? Number(
            (
              m.reviews.reduce((sum, r) => sum + r.rating, 0) / reviewsCount
            ).toFixed(2)
          )
        : 5.0;

    return {
      id: m.id,
      slug: m.slug,
      name: m.name,
      shortName: m.shortName,
      grade: m.grade,
      experienceYears: m.experienceYears,
      rating,
      reviewsCount,
      nextSlotLabel: slotLabels.get(m.id) ?? "По запросу",
      photoUrl: m.photoUrl,
      specializations: m.specializations,
      serviceSlugs: m.services.map((ms) => ms.service.slug),
    };
  });
}

export async function getPublicMasterDetail(
  slug: string
): Promise<PublicMasterDetail | null> {
  const master = await prisma.master.findFirst({
    where: { slug, isActive: true },
    include: {
      portfolio: {
        orderBy: { sortOrder: "asc" },
      },
      services: {
        where: { service: { isActive: true } },
        include: {
          service: {
            include: { category: { select: { slug: true, name: true } } },
          },
        },
      },
      reviews: {
        where: { isPublished: true },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!master) return null;

  const [upcomingDays, slotLabels] = await Promise.all([
    getUpcomingSlotsForMaster({
      masterId: master.id,
      durationMinutes: 45,
      daysAhead: 5,
    }),
    getNearestSlotLabelsForMasters([master.id], 45, 7),
  ]);

  const reviewsCount = master.reviews.length;
  const rating =
    reviewsCount > 0
      ? Number(
          (
            master.reviews.reduce((sum, r) => sum + r.rating, 0) / reviewsCount
          ).toFixed(2)
        )
      : 5.0;

  return {
    id: master.id,
    slug: master.slug,
    name: master.name,
    shortName: master.shortName,
    grade: master.grade,
    experienceYears: master.experienceYears,
    rating,
    reviewsCount,
    nextSlotLabel: slotLabels.get(master.id) ?? "По запросу",
    photoUrl: master.photoUrl,
    bio: master.bio,
    approach: master.approach,
    education: master.education,
    specializations: master.specializations,
    serviceSlugs: master.services.map((ms) => ms.service.slug),
    portfolio: master.portfolio.map((p) => ({
      id: p.id,
      title: p.title,
      caption: p.caption,
      imageUrl: p.imageUrl,
      serviceTag: p.serviceTag,
      sessions: p.sessions,
    })),
    services: master.services
      .map((ms) => ({
        id: ms.service.id,
        slug: ms.service.slug,
        categorySlug: ms.service.category.slug,
        categoryName: ms.service.category.name,
        name: ms.service.name,
        shortDescription: ms.service.shortDescription,
        fullDescription: ms.service.fullDescription,
        durationMinutes:
          ms.customDurationMinutes ?? ms.service.durationMinutes,
        priceRub: Math.round(
          (ms.customPriceCents ?? ms.service.priceCents) / 100
        ),
        priceFrom: ms.service.priceFrom,
        isPopular: ms.service.isPopular,
        tag: ms.service.tag,
        masterIds: [master.id],
        masterSlugs: [master.slug],
      }))
      .sort((a, b) => a.name.localeCompare(b.name, "ru")),
    reviews: master.reviews.map((r) => ({
      id: r.id,
      masterSlug: master.slug,
      masterName: master.name,
      authorName: r.authorName,
      serviceName: r.serviceName,
      rating: r.rating,
      dateLabel: formatReviewDate(r.createdAt),
      comment: r.comment,
      clinicReply: r.adminReply,
    })),
    upcomingDays,
  };
}

export async function getPublicReviews(limit = 12): Promise<PublicReview[]> {
  const reviews = await prisma.review.findMany({
    where: { isPublished: true },
    orderBy: { createdAt: "desc" },
    take: limit,
    include: {
      master: { select: { slug: true, name: true } },
    },
  });

  return reviews.map((r) => ({
    id: r.id,
    masterSlug: r.master.slug,
    masterName: r.master.name,
    authorName: r.authorName,
    serviceName: r.serviceName,
    rating: r.rating,
    dateLabel: formatReviewDate(r.createdAt),
    comment: r.comment,
    clinicReply: r.adminReply,
  }));
}
