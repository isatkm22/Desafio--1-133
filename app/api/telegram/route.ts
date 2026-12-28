import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";

const TOTAL_ALVO = 8911;

type TelegramUpdate = {
  message?: {
    chat?: { id?: number | string };
    text?: string;
  };
};

async function enviarTelegram(chatId: string, text: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return;

  await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text }),
  });
}

export async function POST(req: Request) {
  const expectedSecret = process.env.TELEGRAM_WEBHOOK_SECRET;
  const receivedSecret = req.headers.get("x-telegram-bot-api-secret-token");

  if (!expectedSecret || receivedSecret !== expectedSecret) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  const update = (await req.json()) as TelegramUpdate;
  const chatId = String(update.message?.chat?.id ?? "");
  const allowedChatId = process.env.TELEGRAM_ALLOWED_CHAT_ID ?? "9101351946";

  if (!chatId || chatId !== allowedChatId) {
    return NextResponse.json({ ok: true });
  }

  const texto = (update.message?.text ?? "").trim();
  if (!texto) return NextResponse.json({ ok: true });

  if (texto === "/status") {
    const itens = await prisma.desafioNumero.findMany();
    const guardados = itens.filter((item) => item.status === "GUARDADO");
    const total = guardados.reduce((acc, item) => acc + item.valor, 0);
    const pct = ((total / TOTAL_ALVO) * 100).toFixed(1);
    await enviarTelegram(chatId, `Desafio 1-133\nGuardado: R$ ${total} / R$ ${TOTAL_ALVO} (${pct}%)\nMarcados: ${guardados.length}/133`);
    return NextResponse.json({ ok: true });
  }

  if (texto === "/desfazer") {
    const ultimo = await prisma.desafioNumero.findFirst({
      where: { status: "GUARDADO", canal: "TELEGRAM" },
      orderBy: { guardadoEm: "desc" },
    });
    if (!ultimo) {
      await enviarTelegram(chatId, "Nenhum lançamento recente via Telegram para desfazer.");
      return NextResponse.json({ ok: true });
    }
    await prisma.desafioNumero.update({
      where: { numero: ultimo.numero },
      data: { status: "PENDENTE", guardadoEm: null, canal: null },
    });
    await enviarTelegram(chatId, `Desfeito: número ${ultimo.numero} (R$ ${ultimo.valor}) voltou para PENDENTE.`);
    return NextResponse.json({ ok: true });
  }

  if (texto === "/par") {
    const pendentes = await prisma.desafioNumero.findMany({ where: { status: "PENDENTE" }, orderBy: { numero: "asc" } });
    const setPendentes = new Set(pendentes.map((item) => item.numero));
    const par = pendentes.find((item) => item.numero < 67 && setPendentes.has(134 - item.numero));
    if (!par) {
      await enviarTelegram(chatId, "Não há mais pares complementares de R$ 134,00 disponíveis.");
      return NextResponse.json({ ok: true });
    }
    await enviarTelegram(chatId, `Sugestão de par (R$ 134,00): ${par.numero} + ${134 - par.numero}`);
    return NextResponse.json({ ok: true });
  }

  if (texto === "/sortear") {
    const pendentes = await prisma.desafioNumero.findMany({ where: { status: "PENDENTE" } });
    if (pendentes.length === 0) {
      await enviarTelegram(chatId, "Desafio concluído! Todos os 133 números já estão guardados.");
      return NextResponse.json({ ok: true });
    }
    const escolhido = pendentes[Math.floor(Math.random() * pendentes.length)];
    await enviarTelegram(chatId, `Sorteado: número ${escolhido.numero} (R$ ${escolhido.valor}).`);
    return NextResponse.json({ ok: true });
  }

  const numeros = texto
    .split(/[\s,;]+/)
    .map((numero) => Number(numero))
    .filter((numero) => Number.isInteger(numero) && numero >= 1 && numero <= 133);

  if (numeros.length === 0) {
    await enviarTelegram(chatId, "Envia um número (ex.: 42 ou 12 122) ou usa /status, /par, /sortear, /desfazer.");
    return NextResponse.json({ ok: true });
  }

  await prisma.$transaction(
    numeros.map((numero) =>
      prisma.desafioNumero.update({
        where: { numero },
        data: { status: "GUARDADO", guardadoEm: new Date(), canal: "TELEGRAM" },
      })
    )
  );
  await enviarTelegram(chatId, `Marcado(s) como GUARDADO: ${numeros.join(", ")}.`);
  return NextResponse.json({ ok: true });
}
