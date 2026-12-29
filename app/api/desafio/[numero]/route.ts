import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { getSessionUserId } from "../../../../lib/auth";

const MARKED_SOURCES = new Set(["WEB", "TELEGRAM"]);

type RouteContext = {
  params: Promise<{ numero: string }>;
};

export async function GET(req: Request) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const requestedId = searchParams.get("challengeId");

  const challenge = requestedId
    ? await prisma.challenge.findFirst({
        where: { id: requestedId, userId },
        include: { entries: { orderBy: { dayNumber: "asc" } } },
      })
    : await prisma.challenge.findFirst({
        where: { userId, status: "ACTIVE" },
        orderBy: { createdAt: "desc" },
        include: { entries: { orderBy: { dayNumber: "asc" } } },
      });

  if (!challenge) {
    return NextResponse.json(
      { resumo: null, itens: [] },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const itens = challenge.entries.map((entry) => {
    const valor = Number(entry.amount);
    const guardado = MARKED_SOURCES.has(entry.source);
    return {
      numero: entry.dayNumber,
      valor,
      status: guardado ? ("GUARDADO" as const) : ("PENDENTE" as const),
    };
  });

  const totalAlvo = itens.reduce((acc, item) => acc + item.valor, 0);
  const guardados = itens.filter((item) => item.status === "GUARDADO");
  const totalGuardado = guardados.reduce((acc, item) => acc + item.valor, 0);
  const restante = Math.max(0, totalAlvo - totalGuardado);
  const percentual =
    totalAlvo > 0 ? Number(((totalGuardado / totalAlvo) * 100).toFixed(1)) : 0;
  const statusDerivado =
    itens.length > 0 && guardados.length === itens.length
      ? ("COMPLETED" as const)
      : challenge.status;

  return NextResponse.json(
    {
      resumo: {
        challengeId: challenge.id,
        titulo: challenge.title,
        inicio: challenge.startNumber,
        fim: challenge.endNumber,
        status: statusDerivado,
        totalAlvo,
        totalGuardado,
        restante,
        qtdGuardados: guardados.length,
        totalItens: itens.length,
        percentual,
      },
      itens,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function PATCH(req: Request, context: RouteContext) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const { numero: numeroTexto } = await context.params;
  const dayNumber = Number(numeroTexto);
  if (!Number.isInteger(dayNumber) || dayNumber < 1) {
    return NextResponse.json({ error: "Número inválido." }, { status: 400 });
  }

  const { searchParams } = new URL(req.url);
  const requestedId = searchParams.get("challengeId");
  const challenge = requestedId
    ? await prisma.challenge.findFirst({
        where: { id: requestedId, userId },
      })
    : await prisma.challenge.findFirst({
        where: { userId, status: "ACTIVE" },
        orderBy: { createdAt: "desc" },
      });

  if (!challenge) {
    return NextResponse.json({ error: "Desafio não encontrado." }, { status: 404 });
  }
  if (dayNumber < challenge.startNumber || dayNumber > challenge.endNumber) {
    return NextResponse.json({ error: "Número fora do desafio." }, { status: 400 });
  }

  const item = await prisma.challengeEntry.findUnique({
    where: {
      challengeId_dayNumber: {
        challengeId: challenge.id,
        dayNumber,
      },
    },
  });
  if (!item) {
    return NextResponse.json({ error: "Número não encontrado." }, { status: 404 });
  }

  const guardado = MARKED_SOURCES.has(item.source);
  await prisma.challengeEntry.update({
    where: { id: item.id },
    data: guardado
      ? { source: "SEED", note: null, markedAt: null }
      : { source: "WEB", createdAt: new Date(), markedAt: new Date() },
  });

  return NextResponse.json(
    { ok: true, guardado: !guardado },
    { headers: { "Cache-Control": "no-store" } }
  );
}
