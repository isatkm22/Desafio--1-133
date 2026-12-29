import { NextResponse } from "next/server";
import { prisma } from "../../../../../lib/prisma";
import { getSessionUserId } from "../../../../../lib/auth";

type RouteContext = { params: Promise<{ id: string }> };

export async function DELETE(_req: Request, context: RouteContext) {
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
    await tx.challenge.delete({ where: { id } });

    if (challenge.status === "ACTIVE") {
      const nextChallenge = await tx.challenge.findFirst({
        where: { userId },
        orderBy: { createdAt: "desc" },
        select: { id: true },
      });

      if (nextChallenge) {
        await tx.challenge.update({
          where: { id: nextChallenge.id },
          data: { status: "ACTIVE", completedAt: null },
        });
      }
    }
  });

  return NextResponse.json({ ok: true, deletedId: id }, { headers: { "Cache-Control": "no-store" } });
}