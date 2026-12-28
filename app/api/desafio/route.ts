import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";

const TOTAL_ALVO = 8911;

export async function GET() {
  const quantidade = await prisma.desafioNumero.count();

  if (quantidade === 0) {
    await prisma.desafioNumero.createMany({
      data: Array.from({ length: 133 }, (_, indice) => ({
        numero: indice + 1,
        valor: indice + 1,
      })),
    });
  }

  const itens = await prisma.desafioNumero.findMany({
    orderBy: { numero: "asc" },
  });
  const guardados = itens.filter((item) => item.status === "GUARDADO");
  const totalGuardado = guardados.reduce((total, item) => total + item.valor, 0);
  const restante = TOTAL_ALVO - totalGuardado;

  return NextResponse.json({
    itens,
    resumo: {
      totalAlvo: TOTAL_ALVO,
      totalGuardado,
      restante,
      qtdGuardados: guardados.length,
      totalItens: itens.length,
      percentual: itens.length === 0 ? 0 : Number(((totalGuardado / TOTAL_ALVO) * 100).toFixed(1)),
    },
  });
}
