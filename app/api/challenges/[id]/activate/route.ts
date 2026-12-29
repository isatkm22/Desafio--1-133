import { NextResponse } from "next/server";
import { prisma } from "../../../../../lib/prisma";
import { getSessionUserId } from "../../../../../lib/auth";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(_req: Request, context: RouteContext) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const { id } = await context.params;
  const challenge = await prisma.challenge.findFirst({
    where: { id, userId },
    select: { id: true, status: true },
  });

  if (!challenge) {
    return NextResponse.json({ error: "Desafio não encontrado." }, { status: 404 });
  }

  await prisma.$transaction(async (tx) => {
    await tx.challenge.updateMany({
      where: { userId, status: "ACTIVE" },
      data: { status: "ARCHIVED", completedAt: null },
    });
    await tx.challenge.update({
      where: { id: challenge.id },
      data: { status: "ACTIVE", completedAt: null },
    });
  });

  return NextResponse.json(
    { ok: true, activeId: challenge.id },
    { headers: { "Cache-Control": "no-store" } }
  );
}