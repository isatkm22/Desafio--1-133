import crypto from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { getSessionUserId } from "../../../../lib/auth";

export async function POST() {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const code = crypto.randomBytes(3).toString("hex").toUpperCase();
  const expiresAt = new Date(Date.now() + 1000 * 60 * 15);

  await prisma.user.update({
    where: { id: userId },
    data: { linkCode: code, linkExpiresAt: expiresAt },
  });

  const botUsername = process.env.TELEGRAM_BOT_USERNAME;
  const deepLink = botUsername ? `https://t.me/${botUsername}?start=${code}` : null;

  return NextResponse.json(
    { code, expiresAt, deepLink },
    { headers: { "Cache-Control": "no-store" } }
  );
}