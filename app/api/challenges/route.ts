import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";
import { getSessionUserId } from "../../../lib/auth";

const MARKED_SOURCES = new Set(["WEB", "TELEGRAM"]);

export async function GET() {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const challenges = await prisma.challenge.findMany({
    where: { userId },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    include: {
      entries: {
        select: { amount: true, source: true },
      },
    },
  });

  const payload = challenges.map((c) => {
    const totalTarget = c.entries.reduce((acc, e) => acc + Number(e.amount), 0);
    const markedEntries = c.entries.filter((e) => MARKED_SOURCES.has(e.source));
    const savedAmount = markedEntries.reduce((acc, e) => acc + Number(e.amount), 0);

    return {
      id: c.id,
      title: c.title,
      startNumber: c.startNumber,
      endNumber: c.endNumber,
      status: c.status,
      completedAt: c.completedAt,
      markedCount: markedEntries.length,
      totalCount: c.entries.length,
      savedAmount,
      totalTarget,
    };
  });

  return NextResponse.json({ challenges: payload }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const body = await req.json();
  const startNumber = Number(body.startNumber ?? 1);
  const endNumber = Number(body.endNumber);

  if (
    !Number.isInteger(startNumber) ||
    !Number.isInteger(endNumber) ||
    startNumber < 1 ||
    endNumber <= startNumber ||
    endNumber - startNumber > 1000
  ) {
    return NextResponse.json(
      { error: "Intervalo inválido. Use números inteiros (ex.: 1 até 150, máx. 1000 itens)." },
      { status: 400 }
    );
  }

  const title =
    typeof body.title === "string" && body.title.trim()
      ? body.title.trim().slice(0, 80)
      : `Desafio ${startNumber}-${endNumber}`;

  const entriesData = [];
  for (let day = startNumber; day <= endNumber; day++) {
    entriesData.push({
      userId,
      dayNumber: day,
      amount: day,
      source: "SEED",
    });
  }

  const created = await prisma.$transaction(async (tx) => {
    // Opcional: arquiva/mantém anteriores como COMPLETED ou ARCHIVED se você quiser apenas 1 ACTIVE por vez
    const challenge = await tx.challenge.create({
      data: {
        userId,
        title,
        startNumber,
        endNumber,
        status: "ACTIVE",
      },
    });

    await tx.challengeEntry.createMany({
      data: entriesData.map((item) => ({ ...item, challengeId: challenge.id })),
    });

    return challenge;
  });

  return NextResponse.json({ id: created.id, challenge: created }, { status: 201 });
}