import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";
import { getSessionUserId } from "../../../lib/auth";

const MARKED_SOURCES = new Set(["WEB", "TELEGRAM"]);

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
      markedAt: entry.markedAt?.toISOString() ?? null,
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
  const historico = challenge.entries
    .filter((entry) => MARKED_SOURCES.has(entry.source) && entry.markedAt)
    .sort((a, b) => (b.markedAt?.getTime() ?? 0) - (a.markedAt?.getTime() ?? 0))
    .slice(0, 10)
    .map((entry) => ({
      numero: entry.dayNumber,
      valor: Number(entry.amount),
      markedAt: entry.markedAt?.toISOString() ?? null,
    }));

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
      historico,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
