import "dotenv/config";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import {
  BookingSource,
  BookingStatus,
  ExceptionStatus,
  ExceptionType,
  PrismaClient,
  Role,
} from "@prisma/client";
import {
  MASTERS,
  REVIEWS,
  SERVICE_CATEGORIES,
  SERVICES,
} from "../src/lib/mock-data";

const prisma = new PrismaClient();

function makeToken(): string {
  return crypto.randomBytes(12).toString("base64url");
}

function dateOffsetUtc(days: number, hourMoscow = 12, minute = 0): Date {
  const now = new Date();
  const base = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + days)
  );
  // Moscow is UTC+3
  base.setUTCHours(hourMoscow - 3, minute, 0, 0);
  return base;
}

function dateOnlyUtc(days: number): Date {
  const now = new Date();
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + days)
  );
}

const MASTER_CREDENTIALS: Record<string, string> = {
  "elena-vorontsova": "elena@velours-clinic.ru",
  "sofia-belskaya": "sofia@velours-clinic.ru",
  "marina-orlova": "marina@velours-clinic.ru",
  "victoria-gromova": "victoria@velours-clinic.ru",
};

async function main() {
  console.log("Seeding VELOURS Clinic database...");

  const adminEmail = (process.env.SEED_ADMIN_EMAIL || "admin@velours-clinic.ru").toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || "ChangeMe123!";
  const adminHash = await bcrypt.hash(adminPassword, 10);
  const masterHash = await bcrypt.hash("Master123!", 10);

  // 1. Admin user
  await prisma.user.upsert({
    where: { email: adminEmail },
    update: { role: Role.ADMIN, name: "Администратор VELOURS", isActive: true },
    create: {
      email: adminEmail,
      passwordHash: adminHash,
      role: Role.ADMIN,
      name: "Администратор VELOURS",
      isActive: true,
    },
  });

  // 2. Service Categories
  const categoryMap = new Map<string, string>();
  for (let i = 0; i < SERVICE_CATEGORIES.length; i++) {
    const c = SERVICE_CATEGORIES[i];
    const row = await prisma.serviceCategory.upsert({
      where: { slug: c.slug },
      update: { name: c.name, description: c.description, sortOrder: i },
      create: { slug: c.slug, name: c.name, description: c.description, sortOrder: i },
    });
    categoryMap.set(c.slug, row.id);
  }

  // 3. Services
  const serviceMap = new Map<string, { id: string; priceCents: number; durationMinutes: number }>();
  for (let i = 0; i < SERVICES.length; i++) {
    const s = SERVICES[i];
    const categoryId = categoryMap.get(s.categorySlug);
    if (!categoryId) continue;
    const priceCents = s.priceRub * 100;
    const row = await prisma.service.upsert({
      where: { slug: s.slug },
      update: {
        categoryId,
        name: s.name,
        shortDescription: s.shortDescription,
        fullDescription: s.fullDescription,
        durationMinutes: s.durationMinutes,
        priceCents,
        priceFrom: Boolean(s.priceFrom),
        tag: s.tag ?? null,
        isPopular: s.isPopular,
        isActive: true,
        sortOrder: i,
      },
      create: {
        categoryId,
        slug: s.slug,
        name: s.name,
        shortDescription: s.shortDescription,
        fullDescription: s.fullDescription,
        durationMinutes: s.durationMinutes,
        priceCents,
        priceFrom: Boolean(s.priceFrom),
        tag: s.tag ?? null,
        isPopular: s.isPopular,
        isActive: true,
        sortOrder: i,
      },
    });
    serviceMap.set(s.slug, {
      id: row.id,
      priceCents: row.priceCents,
      durationMinutes: row.durationMinutes,
    });
  }

  // 4. Masters + User accounts + Portfolio + WorkingHours + MasterService
  const masterMap = new Map<string, string>();
  for (let i = 0; i < MASTERS.length; i++) {
    const m = MASTERS[i];
    const email = MASTER_CREDENTIALS[m.slug] ?? `${m.slug}@velours-clinic.ru`;
    const user = await prisma.user.upsert({
      where: { email },
      update: { name: m.name, role: Role.MASTER, isActive: true },
      create: {
        email,
        passwordHash: masterHash,
        role: Role.MASTER,
        name: m.name,
        isActive: true,
      },
    });

    const master = await prisma.master.upsert({
      where: { slug: m.slug },
      update: {
        userId: user.id,
        name: m.name,
        shortName: m.shortName,
        grade: m.grade,
        experienceYears: m.experienceYears,
        bio: m.bio,
        approach: m.approach,
        education: m.education,
        specializations: m.specializations,
        photoUrl: m.photoUrl,
        sortOrder: i,
        isActive: true,
      },
      create: {
        userId: user.id,
        slug: m.slug,
        name: m.name,
        shortName: m.shortName,
        grade: m.grade,
        experienceYears: m.experienceYears,
        bio: m.bio,
        approach: m.approach,
        education: m.education,
        specializations: m.specializations,
        photoUrl: m.photoUrl,
        sortOrder: i,
        isActive: true,
      },
    });
    masterMap.set(m.slug, master.id);

    // Portfolio items (recreate only if empty to stay idempotent)
    const existingPortfolio = await prisma.portfolioItem.count({
      where: { masterId: master.id },
    });
    if (existingPortfolio === 0) {
      await prisma.portfolioItem.createMany({
        data: m.portfolio.map((p, idx) => ({
          masterId: master.id,
          title: p.title,
          caption: p.caption,
          imageUrl: p.imageUrl,
          serviceTag: p.serviceTag,
          sessions: p.sessions,
          sortOrder: idx,
        })),
      });
    }

    // MasterService relations
    for (const srvSlug of m.serviceSlugs) {
      const srv = serviceMap.get(srvSlug);
      if (!srv) continue;
      await prisma.masterService.upsert({
        where: { masterId_serviceId: { masterId: master.id, serviceId: srv.id } },
        update: {},
        create: { masterId: master.id, serviceId: srv.id },
      });
    }

    // Regular WorkingHours (0=Sun..6=Sat)
    const offDay = i % 2 === 0 ? 0 : 1; // Sun off for Elena/Marina, Mon off for Sofia/Victoria
    for (let day = 0; day < 7; day++) {
      await prisma.workingHours.upsert({
        where: { masterId_dayOfWeek: { masterId: master.id, dayOfWeek: day } },
        update: {
          isWorking: day !== offDay,
          startTime: "10:00",
          endTime: "20:00",
          breakStart: "14:00",
          breakEnd: "15:00",
        },
        create: {
          masterId: master.id,
          dayOfWeek: day,
          isWorking: day !== offDay,
          startTime: "10:00",
          endTime: "20:00",
          breakStart: "14:00",
          breakEnd: "15:00",
        },
      });
    }
  }

  // 5. Schedule exceptions (demo)
  const elenaId = masterMap.get("elena-vorontsova");
  const sofiaId = masterMap.get("sofia-belskaya");
  const marinaId = masterMap.get("marina-orlova");
  const victoriaId = masterMap.get("victoria-gromova");

  if (elenaId && marinaId) {
    const existingExceptions = await prisma.scheduleException.count();
    if (existingExceptions === 0) {
      await prisma.scheduleException.createMany({
        data: [
          {
            masterId: elenaId,
            date: dateOnlyUtc(6),
            type: ExceptionType.CUSTOM_HOURS,
            startTime: "11:00",
            endTime: "18:00",
            reason: "Обучающий семинар утром",
            status: ExceptionStatus.APPROVED,
            createdByRole: Role.ADMIN,
          },
          {
            masterId: marinaId,
            date: dateOnlyUtc(5),
            type: ExceptionType.EXTRA_BREAK,
            startTime: "16:30",
            endTime: "17:30",
            reason: "Калибровка аппарата BBL Hero",
            status: ExceptionStatus.APPROVED,
            createdByRole: Role.ADMIN,
          },
          {
            masterId: marinaId,
            date: dateOnlyUtc(10),
            type: ExceptionType.DAY_OFF,
            reason: "Выходной день",
            status: ExceptionStatus.APPROVED,
            createdByRole: Role.ADMIN,
          },
        ],
      });
    }
  }

  // 6. Clients
  const seedClients = [
    { name: "Анастасия К.", phone: "79991110001", email: "anastasia@example.com" },
    { name: "Валерия М.", phone: "79991110002", email: "valeria@example.com" },
    { name: "Екатерина Л.", phone: "79991110003", email: "ekaterina@example.com" },
    { name: "Полина Д.", phone: "79991110004", email: "polina@example.com" },
    { name: "Ольга С.", phone: "79991110005", email: "olga@example.com" },
    { name: "Дарья Р.", phone: "79991110006", email: "daria@example.com" },
  ];

  const clientIds: string[] = [];
  for (const c of seedClients) {
    const row = await prisma.client.upsert({
      where: { phone: c.phone },
      update: { name: c.name, email: c.email },
      create: c,
    });
    clientIds.push(row.id);
  }

  // Private clinical note example
  if (elenaId && clientIds[0]) {
    const notesCount = await prisma.clientNote.count({
      where: { clientId: clientIds[0], masterId: elenaId },
    });
    if (notesCount === 0) {
      await prisma.clientNote.create({
        data: {
          clientId: clientIds[0],
          masterId: elenaId,
          content:
            "Тонкая чувствительная кожа, склонность к сухости в зимний период. Аллергий нет. Рекомендован контроль после Ultraformer MPT через 6 недель.",
        },
      });
    }
  }

  // 7. Bookings (if none exist yet)
  const bookingsCount = await prisma.booking.count();
  if (bookingsCount === 0 && elenaId && sofiaId && marinaId && victoriaId) {
    const srvSmas = serviceMap.get("smas-ultraformer-mpt")!;
    const srvBbl = serviceMap.get("bbl-hero-photorejuvenation")!;
    const srvProfhilo = serviceMap.get("biorevitalization-profhilo")!;
    const srvLips = serviceMap.get("contour-modeling-lips")!;
    const srvGlass = serviceMap.get("velours-glass-skin-ritual")!;
    const srvMorpheus = serviceMap.get("morpheus8-rf-lifting")!;

    const mkEnd = (start: Date, mins: number) =>
      new Date(start.getTime() + mins * 60_000);

    const demoBookings = [
      {
        masterId: elenaId,
        serviceId: srvSmas.id,
        clientId: clientIds[0],
        startsAt: dateOffsetUtc(-14, 11, 0),
        endsAt: mkEnd(dateOffsetUtc(-14, 11, 0), srvSmas.durationMinutes),
        priceCents: srvSmas.priceCents,
        durationMinutes: srvSmas.durationMinutes,
        status: BookingStatus.COMPLETED,
        source: BookingSource.WEB,
        linkToken: makeToken(),
      },
      {
        masterId: sofiaId,
        serviceId: srvLips.id,
        clientId: clientIds[1],
        startsAt: dateOffsetUtc(-10, 12, 0),
        endsAt: mkEnd(dateOffsetUtc(-10, 12, 0), srvLips.durationMinutes),
        priceCents: srvLips.priceCents,
        durationMinutes: srvLips.durationMinutes,
        status: BookingStatus.COMPLETED,
        source: BookingSource.TELEGRAM_MINIAPP,
        linkToken: makeToken(),
      },
      {
        masterId: marinaId,
        serviceId: srvBbl.id,
        clientId: clientIds[2],
        startsAt: dateOffsetUtc(-7, 15, 30),
        endsAt: mkEnd(dateOffsetUtc(-7, 15, 30), srvBbl.durationMinutes),
        priceCents: srvBbl.priceCents,
        durationMinutes: srvBbl.durationMinutes,
        status: BookingStatus.COMPLETED,
        source: BookingSource.WEB,
        linkToken: makeToken(),
      },
      {
        masterId: victoriaId,
        serviceId: srvGlass.id,
        clientId: clientIds[3],
        startsAt: dateOffsetUtc(-3, 17, 0),
        endsAt: mkEnd(dateOffsetUtc(-3, 17, 0), srvGlass.durationMinutes),
        priceCents: srvGlass.priceCents,
        durationMinutes: srvGlass.durationMinutes,
        status: BookingStatus.COMPLETED,
        source: BookingSource.TELEGRAM_MINIAPP,
        linkToken: makeToken(),
      },
      {
        masterId: elenaId,
        serviceId: srvProfhilo.id,
        clientId: clientIds[4],
        startsAt: dateOffsetUtc(-2, 13, 0),
        endsAt: mkEnd(dateOffsetUtc(-2, 13, 0), srvProfhilo.durationMinutes),
        priceCents: srvProfhilo.priceCents,
        durationMinutes: srvProfhilo.durationMinutes,
        status: BookingStatus.COMPLETED,
        source: BookingSource.ADMIN,
        linkToken: makeToken(),
      },
      {
        masterId: marinaId,
        serviceId: srvMorpheus.id,
        clientId: clientIds[5],
        startsAt: dateOffsetUtc(-5, 11, 0),
        endsAt: mkEnd(dateOffsetUtc(-5, 11, 0), srvMorpheus.durationMinutes),
        priceCents: srvMorpheus.priceCents,
        durationMinutes: srvMorpheus.durationMinutes,
        status: BookingStatus.NO_SHOW,
        source: BookingSource.WEB,
        linkToken: makeToken(),
      },
      // Upcoming confirmed bookings
      {
        masterId: elenaId,
        serviceId: srvProfhilo.id,
        clientId: clientIds[0],
        startsAt: dateOffsetUtc(1, 15, 0),
        endsAt: mkEnd(dateOffsetUtc(1, 15, 0), srvProfhilo.durationMinutes),
        priceCents: srvProfhilo.priceCents,
        durationMinutes: srvProfhilo.durationMinutes,
        status: BookingStatus.CONFIRMED,
        source: BookingSource.WEB,
        linkToken: makeToken(),
      },
      {
        masterId: sofiaId,
        serviceId: srvProfhilo.id,
        clientId: clientIds[1],
        startsAt: dateOffsetUtc(2, 16, 0),
        endsAt: mkEnd(dateOffsetUtc(2, 16, 0), srvProfhilo.durationMinutes),
        priceCents: srvProfhilo.priceCents,
        durationMinutes: srvProfhilo.durationMinutes,
        status: BookingStatus.CONFIRMED,
        source: BookingSource.TELEGRAM_MINIAPP,
        linkToken: makeToken(),
      },
      {
        masterId: victoriaId,
        serviceId: srvGlass.id,
        clientId: clientIds[3],
        startsAt: dateOffsetUtc(3, 12, 0),
        endsAt: mkEnd(dateOffsetUtc(3, 12, 0), srvGlass.durationMinutes),
        priceCents: srvGlass.priceCents,
        durationMinutes: srvGlass.durationMinutes,
        status: BookingStatus.CONFIRMED,
        source: BookingSource.WEB,
        linkToken: makeToken(),
      },
    ];

    for (const b of demoBookings) {
      await prisma.booking.create({ data: b });
    }
  }

  // 8. Reviews
  const existingReviews = await prisma.review.count();
  if (existingReviews === 0) {
    for (let i = 0; i < REVIEWS.length; i++) {
      const r = REVIEWS[i];
      const masterId = masterMap.get(r.masterSlug);
      if (!masterId) continue;
      await prisma.review.create({
        data: {
          masterId,
          clientId: clientIds[i] ?? null,
          authorName: r.authorName,
          serviceName: r.serviceName,
          rating: r.rating,
          comment: r.comment,
          adminReply: r.clinicReply ?? null,
          isPublished: true,
        },
      });
    }
  }

  console.log("Seed completed successfully.");
  console.log(`Admin login: ${adminEmail} / ${adminPassword}`);
  console.log("Master logins: elena|sofia|marina|victoria@velours-clinic.ru / Master123!");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
