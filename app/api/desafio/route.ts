import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";

export async function GET() {
  const itens = await prisma.desafioNumero.findMany({
    orderBy: { numero: "asc" },
  });

  const totalAlvo = itens.reduce((total, item) => total + item.valor, 0);
  const totalGuardado = itens.reduce(
    (total, item) => total + (item.status === "GUARDADO" ? item.valor : 0),
    0
  );
  const qtdGuardados = itens.filter((item) => item.status === "GUARDADO").length;

  return NextResponse.json({
    resumo: {
      totalAlvo,
      totalGuardado,
      restante: totalAlvo - totalGuardado,
      qtdGuardados,
      totalItens: itens.length,
      percentual: itens.length
        ? Math.round((qtdGuardados / itens.length) * 100)
        : 0,
    },
    itens: itens.map((item) => ({
      numero: item.numero,
      valor: item.valor,
      status: item.status,
    })),
  }, {
    headers: { "Cache-Control": "no-store" },
  });
}