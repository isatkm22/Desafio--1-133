import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";

type RouteContext = {
  params: Promise<{ numero: string }>;
};

export async function PATCH(_request: Request, context: RouteContext) {
  const { numero: numeroTexto } = await context.params;
  const numero = Number(numeroTexto);

  if (!Number.isInteger(numero) || numero < 1 || numero > 133) {
    return NextResponse.json({ error: "Número inválido." }, { status: 400 });
  }

  const item = await prisma.desafioNumero.findUnique({ where: { numero } });
  if (!item) {
    return NextResponse.json({ error: "Número não encontrado." }, { status: 404 });
  }

  const guardado = item.status === "GUARDADO";
  await prisma.desafioNumero.update({
    where: { numero },
    data: guardado
      ? { status: "PENDENTE", guardadoEm: null, canal: null }
      : { status: "GUARDADO", guardadoEm: new Date(), canal: "WEB" },
  });

  return NextResponse.json({ ok: true });
}
