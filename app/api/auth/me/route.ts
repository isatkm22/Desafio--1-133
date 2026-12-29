import crypto from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";

function verifyPassword(password: string, storedHash: string) {
  const [salt, key] = storedHash.split(":");
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuffer = Buffer.from(key, "hex");
  if (derived.length !== keyBuffer.length) return false;
  return crypto.timingSafeEqual(derived, keyBuffer);
}

function hashPassword(password: string) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export async function GET() {
  try {
    const userId = await getSessionUserId();
    if (!userId) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        telegramChatId: true,
      },
    });
    if (!user) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    return NextResponse.json(
      {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          telegramLinked: Boolean(user.telegramChatId),
        },
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("Erro ao carregar perfil:", err);
    return NextResponse.json({ error: "Erro ao carregar perfil." }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const userId = await getSessionUserId();
    if (!userId) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const body = await req.json();
    const hasName = Object.prototype.hasOwnProperty.call(body, "name");
    const hasEmail = Object.prototype.hasOwnProperty.call(body, "email");
    const hasCurrentPassword = Object.prototype.hasOwnProperty.call(body, "currentPassword");
    const hasNewPassword = Object.prototype.hasOwnProperty.call(body, "newPassword");

    if (!hasName && !hasEmail && !hasCurrentPassword && !hasNewPassword) {
      return NextResponse.json({ error: "Nenhuma alteração informada." }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        passwordHash: true,
        telegramChatId: true,
      },
    });
    if (!user) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    let name = user.name;
    if (hasName) {
      if (typeof body.name !== "string" && body.name !== null) {
        return NextResponse.json({ error: "Nome inválido." }, { status: 400 });
      }
      name = body.name === null ? null : body.name.trim() || null;
    }

    let email = user.email;
    if (hasEmail) {
      if (typeof body.email !== "string" || !body.email.trim()) {
        return NextResponse.json({ error: "E-mail inválido." }, { status: 400 });
      }
      email = body.email.trim().toLowerCase();
      if (!email.includes("@")) {
        return NextResponse.json({ error: "E-mail inválido." }, { status: 400 });
      }
      if (email !== user.email) {
        const existing = await prisma.user.findUnique({ where: { email } });
        if (existing) {
          return NextResponse.json({ error: "Este e-mail já está em uso." }, { status: 409 });
        }
      }
    }

    let passwordHash: string | undefined;
    if (hasCurrentPassword || hasNewPassword) {
      if (
        !hasCurrentPassword ||
        !hasNewPassword ||
        typeof body.currentPassword !== "string" ||
        typeof body.newPassword !== "string"
      ) {
        return NextResponse.json(
          { error: "Informe a senha atual e a nova senha." },
          { status: 400 }
        );
      }
      if (body.newPassword.length < 6) {
        return NextResponse.json(
          { error: "A nova senha deve ter pelo menos 6 caracteres." },
          { status: 400 }
        );
      }
      if (!user.passwordHash || !verifyPassword(body.currentPassword, user.passwordHash)) {
        return NextResponse.json({ error: "Senha atual inválida." }, { status: 401 });
      }
      passwordHash = hashPassword(body.newPassword);
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: {
        name,
        email,
        ...(passwordHash ? { passwordHash } : {}),
      },
      select: {
        id: true,
        name: true,
        email: true,
        telegramChatId: true,
      },
    });

    return NextResponse.json(
      {
        user: {
          id: updated.id,
          name: updated.name,
          email: updated.email,
          telegramLinked: Boolean(updated.telegramChatId),
        },
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("Erro ao editar perfil:", err);
    return NextResponse.json({ error: "Erro ao editar perfil." }, { status: 500 });
  }
}
