import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { getSessionUserId } from "../../../../lib/auth";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, context: RouteContext) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const { id } = await context.params;
  const challenge = await prisma.challenge.findFirst({
    where: { id, userId },
  });
  if (!challenge) {
    return NextResponse.json({ error: "Desafio não encontrado." }, { status: 404 });
  }

  const body = await req.json();
  const hasTitle = Object.prototype.hasOwnProperty.call(body, "title");
  const hasStart = Object.prototype.hasOwnProperty.call(body, "startNumber");
  const hasEnd = Object.prototype.hasOwnProperty.call(body, "endNumber");
  if (!hasTitle && !hasStart && !hasEnd) {
    return NextResponse.json({ error: "Nenhuma alteração informada." }, { status: 400 });
  }

  let title = challenge.title;
  if (hasTitle) {
    if (typeof body.title !== "string" || !body.title.trim()) {
      return NextResponse.json({ error: "Título inválido." }, { status: 400 });
    }
    title = body.title.trim().slice(0, 80);
  }

  const startNumber = hasStart ? Number(body.startNumber) : challenge.startNumber;
  const endNumber = hasEnd ? Number(body.endNumber) : challenge.endNumber;
  if (
    !Number.isInteger(startNumber) ||
    !Number.isInteger(endNumber) ||
    startNumber < 1 ||
    endNumber <= startNumber ||
    endNumber - startNumber > 1000
  ) {
    return NextResponse.json(
      { error: "Intervalo inválido. Use números inteiros e máximo de 1000 itens." },
      { status: 400 }
    );
  }

  const intervalChanged =
    startNumber !== challenge.startNumber || endNumber !== challenge.endNumber;

  const updated = await prisma.$transaction(async (tx) => {
    if (intervalChanged) {
      await tx.challengeEntry.deleteMany({
        where: {
          challengeId: id,
          OR: [
            { dayNumber: { lt: startNumber } },
            { dayNumber: { gt: endNumber } },
          ],
        },
      });

      const existingEntries = await tx.challengeEntry.findMany({
        where: {
          challengeId: id,
          dayNumber: { gte: startNumber, lte: endNumber },
        },
        select: { dayNumber: true },
      });
      const existingDays = new Set(existingEntries.map((entry) => entry.dayNumber));
      const missingEntries = [];
      for (let dayNumber = startNumber; dayNumber <= endNumber; dayNumber++) {
        if (!existingDays.has(dayNumber)) {
          missingEntries.push({
            challengeId: id,
            userId,
            dayNumber,
            amount: dayNumber,
            source: "SEED",
          });
        }
      }
      if (missingEntries.length > 0) {
        await tx.challengeEntry.createMany({ data: missingEntries });
      }
    }

    return tx.challenge.update({
      where: { id },
      data: {
        title,
        startNumber,
        endNumber,
        ...(intervalChanged && challenge.status === "COMPLETED"
          ? { status: "ACTIVE" as const, completedAt: null }
          : {}),
      },
    });
  });

  return NextResponse.json({ ok: true, challenge: updated });
}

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

  return NextResponse.json(
    { ok: true, deletedId: id },
    { headers: { "Cache-Control": "no-store" } }
  );
}
