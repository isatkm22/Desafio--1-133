import crypto from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";

const TOTAL_ALVO = 8911;
const TOTAL_NUMEROS = 133;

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

async function ensureEntriesForUser(userId: string) {
  const count = await prisma.challengeEntry.count({ where: { userId } });
  if (count === TOTAL_NUMEROS) return;

  const existentes = await prisma.challengeEntry.findMany({
    where: { userId },
    select: { dayNumber: true },
  });
  const setExistentes = new Set(existentes.map((e) => e.dayNumber));

  const faltantes = [];
  for (let dia = 1; dia <= TOTAL_NUMEROS; dia++) {
    if (!setExistentes.has(dia)) {
      faltantes.push({
        userId,
        dayNumber: dia,
        amount: dia,
        source: "SEED",
      });
    }
  }

  if (faltantes.length > 0) {
    await prisma.challengeEntry.createMany({ data: faltantes });
  }
}

export async function POST(req: Request) {
  const expectedSecret = process.env.TELEGRAM_WEBHOOK_SECRET;
  const receivedSecret = req.headers.get("x-telegram-bot-api-secret-token");

  if (!expectedSecret || receivedSecret !== expectedSecret) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  const update = (await req.json()) as TelegramUpdate;
  const chatId = update.message?.chat?.id ? String(update.message.chat.id) : "";
  const texto = (update.message?.text ?? "").trim();

  if (!chatId || !texto) {
    return NextResponse.json({ ok: true });
  }

  // 1) Fluxo de vínculo individual: /start <codigo>
  if (texto.startsWith("/start")) {
    const [, rawCode] = texto.split(/\s+/);
    const code = (rawCode ?? "").trim();

    if (!code) {
      await enviarTelegram(
        chatId,
        "Gere seu código de vínculo no painel web do Desafio 1-133 e envie aqui como: /start SEU_CODIGO"
      );
      return NextResponse.json({ ok: true });
    }

    const userByCode = await prisma.user.findUnique({
      where: { linkCode: code },
    });

    if (!userByCode || !userByCode.linkExpiresAt || userByCode.linkExpiresAt < new Date()) {
      await enviarTelegram(chatId, "Código inválido ou expirado. Gere um novo no painel web.");
      return NextResponse.json({ ok: true });
    }

    const chatAlreadyUsed = await prisma.user.findUnique({
      where: { telegramChatId: chatId },
    });

    if (chatAlreadyUsed && chatAlreadyUsed.id !== userByCode.id) {
      await enviarTelegram(chatId, "Este chat do Telegram já está vinculado a outra conta.");
      return NextResponse.json({ ok: true });
    }

    await prisma.user.update({
      where: { id: userByCode.id },
      data: {
        telegramChatId: chatId,
        linkCode: null,
        linkExpiresAt: null,
      },
    });

    await ensureEntriesForUser(userByCode.id);
    await enviarTelegram(
      chatId,
      `Conta vinculada com sucesso (${userByCode.email})! Agora você pode usar /status, /par, /sortear, /desfazer ou enviar números de 1 a 133.`
    );
    return NextResponse.json({ ok: true });
  }

  // 2) Resolve o usuário dono deste chatId
  const user = await prisma.user.findUnique({
    where: { telegramChatId: chatId },
  });

  if (!user) {
    await enviarTelegram(
      chatId,
      "Seu Telegram ainda não está vinculado. Crie sua conta no painel web e envie /start SEU_CODIGO."
    );
    return NextResponse.json({ ok: true });
  }

  await ensureEntriesForUser(user.id);

  if (texto === "/status") {
    const itens = await prisma.challengeEntry.findMany({
      where: { userId: user.id },
    });
    const guardados = itens.filter((item) => item.source === "TELEGRAM" || item.source === "WEB");
    const total = guardados.reduce((acc, item) => acc + Number(item.amount), 0);
    const pct = ((total / TOTAL_ALVO) * 100).toFixed(1);
    await enviarTelegram(
      chatId,
      `Desafio 1-133\nGuardado: R$ ${total.toFixed(0)} / R$ ${TOTAL_ALVO} (${pct}%)\nMarcados: ${guardados.length}/${TOTAL_NUMEROS}`
    );
    return NextResponse.json({ ok: true });
  }

  if (texto === "/desfazer") {
    const ultimo = await prisma.challengeEntry.findFirst({
      where: { userId: user.id, source: "TELEGRAM" },
      orderBy: { createdAt: "desc" },
    });

    if (!ultimo) {
      await enviarTelegram(chatId, "Nenhum lançamento recente via Telegram para desfazer.");
      return NextResponse.json({ ok: true });
    }

    await prisma.challengeEntry.update({
      where: { id: ultimo.id },
      data: { source: "SEED", note: null, markedAt: null },
    });

    await enviarTelegram(
      chatId,
      `Desfeito: número ${ultimo.dayNumber} (R$ ${Number(ultimo.amount).toFixed(0)}) voltou para PENDENTE.`
    );
    return NextResponse.json({ ok: true });
  }

  if (texto === "/par") {
    const pendentes = await prisma.challengeEntry.findMany({
      where: { userId: user.id, source: "SEED" },
      orderBy: { dayNumber: "asc" },
    });
    const setPendentes = new Set(pendentes.map((item) => item.dayNumber));
    const par = pendentes.find(
      (item) => item.dayNumber < 67 && setPendentes.has(134 - item.dayNumber)
    );

    if (!par) {
      await enviarTelegram(chatId, "Não há mais pares complementares de R$ 134,00 disponíveis.");
      return NextResponse.json({ ok: true });
    }

    await enviarTelegram(
      chatId,
      `Sugestão de par (R$ 134,00): ${par.dayNumber} + ${134 - par.dayNumber}`
    );
    return NextResponse.json({ ok: true });
  }

  if (texto === "/sortear") {
    const pendentes = await prisma.challengeEntry.findMany({
      where: { userId: user.id, source: "SEED" },
    });

    if (pendentes.length === 0) {
      await enviarTelegram(chatId, "Desafio concluído! Todos os 133 números já estão guardados.");
      return NextResponse.json({ ok: true });
    }

    const idx = crypto.randomInt(0, pendentes.length);
    const escolhido = pendentes[idx];
    await enviarTelegram(
      chatId,
      `Sorteado: número ${escolhido.dayNumber} (R$ ${Number(escolhido.amount).toFixed(0)}).`
    );
    return NextResponse.json({ ok: true });
  }

  const numeros = texto
    .split(/[\s,;]+/)
    .map((numero) => Number(numero))
    .filter((numero) => Number.isInteger(numero) && numero >= 1 && numero <= TOTAL_NUMEROS);

  if (numeros.length === 0) {
    await enviarTelegram(
      chatId,
      "Envia um número (ex.: 42 ou 12 122) ou usa /status, /par, /sortear, /desfazer."
    );
    return NextResponse.json({ ok: true });
  }

  const activeChallenge = await prisma.challenge.findFirst({
    where: { userId: user.id, status: "ACTIVE" },
    orderBy: { createdAt: "desc" },
  });
  if (!activeChallenge) {
    await enviarTelegram(chatId, "Nenhum desafio ativo encontrado.");
    return NextResponse.json({ ok: true });
  }

  await prisma.$transaction(
    numeros.map((dayNumber) =>
      prisma.challengeEntry.update({
        where: {
          challengeId_dayNumber: {
            challengeId: activeChallenge.id,
            dayNumber,
          },
        },
        data: { source: "TELEGRAM", createdAt: new Date(), markedAt: new Date() },
      })
    )
  );

  await enviarTelegram(chatId, `Marcado(s) como GUARDADO: ${numeros.join(", ")}.`);
  return NextResponse.json({ ok: true });
}