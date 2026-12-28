import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/auth/password";
import { signSessionToken } from "@/lib/auth/jwt";
import { setSessionCookie } from "@/lib/auth/session";

const loginSchema = z.object({
  email: z.string().trim().email("Введите корректный email"),
  password: z.string().min(1, "Введите пароль"),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Некорректный формат запроса" }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Проверьте введённые данные" },
      { status: 400 }
    );
  }

  if (!process.env.DATABASE_URL) {
    return NextResponse.json(
      {
        error:
          "База данных не подключена. Укажите DATABASE_URL и DIRECT_URL в файле .env (см. инструкцию по настройке Neon).",
      },
      { status: 503 }
    );
  }

  try {
    const email = parsed.data.email.toLowerCase();
    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        master: {
          select: { id: true, name: true, isActive: true },
        },
      },
    });

    if (!user || !user.isActive) {
      return NextResponse.json({ error: "Неверный email или пароль" }, { status: 401 });
    }

    const valid = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: "Неверный email или пароль" }, { status: 401 });
    }

    if (user.role === "MASTER" && (!user.master || !user.master.isActive)) {
      return NextResponse.json(
        { error: "Профиль врача деактивирован или не привязан" },
        { status: 403 }
      );
    }

    const sessionPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      masterId: user.master?.id ?? null,
      name: user.master?.name ?? user.name,
    };

    const token = await signSessionToken(sessionPayload);
    await setSessionCookie(token);

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        masterId: sessionPayload.masterId,
        name: sessionPayload.name,
      },
    });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json(
      { error: "Ошибка соединения с базой данных. Проверьте настройки Neon." },
      { status: 503 }
    );
  }
}
