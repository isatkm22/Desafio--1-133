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
  const target = await prisma.challenge.findFirst({ where: { id, userId } });
  if (!target) {
    return NextResponse.json({ error: "Desafio não encontrado." }, { status: 404 });
  }

  await prisma.$transaction([
    prisma.challenge.updateMany({
      where: { userId, status: "ACTIVE", id: { not: id } },
      data: { status: "ARCHIVED" },
    }),
    prisma.challenge.update({
      where: { id },
      data: { status: "ACTIVE", completedAt: null },
    }),
  ]);

  return NextResponse.json({ ok: true, activeId: id });
}