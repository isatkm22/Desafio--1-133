"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";

type ItemDesafio = {
  numero: number;
  valor: number;
  status: "PENDENTE" | "GUARDADO";
};

type ResumoDesafio = {
  challengeId: string;
  titulo: string;
  inicio: number;
  fim: number;
  status: "ACTIVE" | "COMPLETED" | "ARCHIVED";
  totalAlvo: number;
  totalGuardado: number;
  restante: number;
  qtdGuardados: number;
  totalItens: number;
  percentual: number;
};

type DesafioResumoLista = {
  id: string;
  title: string;
  startNumber: number;
  endNumber: number;
  status: "ACTIVE" | "COMPLETED" | "ARCHIVED";
  markedCount: number;
  totalCount: number;
  savedAmount: number;
  totalTarget: number;
};

type LinkTelegram = {
  code: string;
  expiresAt: string;
  deepLink: string | null;
};

export default function HomePage() {
  const [naoAutenticado, setNaoAutenticado] = useState(false);
  const [authModo, setAuthModo] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [authErro, setAuthErro] = useState<string | null>(null);
  const [authEnviando, setAuthEnviando] = useState(false);

  const [desafios, setDesafios] = useState<DesafioResumoLista[]>([]);
  const [challengeIdAtivo, setChallengeIdAtivo] = useState<string>("");
  const [itens, setItens] = useState<ItemDesafio[]>([]);
  const [resumo, setResumo] = useState<ResumoDesafio | null>(null);
  const [filtro, setFiltro] = useState<"TODOS" | "PENDENTE" | "GUARDADO">("TODOS");
  const [busca, setBusca] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [ocupado, setOcupado] = useState<number | null>(null);

  const [mostrarNovoDesafio, setMostrarNovoDesafio] = useState(false);
  const [novoTitulo, setNovoTitulo] = useState("");
  const [novoInicio, setNovoInicio] = useState("1");
  const [novoFim, setNovoFim] = useState("150");
  const [criandoDesafio, setCriandoDesafio] = useState(false);
  const [erroDesafio, setErroDesafio] = useState<string | null>(null);

  const [linkTelegram, setLinkTelegram] = useState<LinkTelegram | null>(null);
  const [gerandoLink, setGerandoLink] = useState(false);

  async function carregar(selectedId?: string) {
    setCarregando(true);
    try {
      const listaRes = await fetch("/api/challenges", { cache: "no-store" });
      if (listaRes.status === 401) {
        setNaoAutenticado(true);
        return;
      }
      setNaoAutenticado(false);

      let lista: DesafioResumoLista[] = [];
      if (listaRes.ok) {
        const listaData = await listaRes.json();
        lista = listaData.challenges ?? [];
        setDesafios(lista);
      }

      const alvoId =
        selectedId ||
        challengeIdAtivo ||
        lista.find((d) => d.status === "ACTIVE")?.id ||
        lista[0]?.id ||
        "";

      const query = alvoId ? `?challengeId=${encodeURIComponent(alvoId)}` : "";
      const res = await fetch(`/api/desafio${query}`, { cache: "no-store" });
      if (res.status === 401) {
        setNaoAutenticado(true);
        return;
      }
      if (!res.ok) return;

      const data = await res.json();
      setResumo(data.resumo);
      setItens(data.itens ?? []);
      if (data.resumo?.challengeId) {
        setChallengeIdAtivo(data.resumo.challengeId);
      }
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function enviarAuth(e: FormEvent) {
    e.preventDefault();
    setAuthErro(null);
    setAuthEnviando(true);
    try {
      const endpoint = authModo === "login" ? "/api/auth/login" : "/api/auth/register";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, name }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthErro(data.error ?? "Falha na autenticação.");
        return;
      }
      setPassword("");
      await carregar();
    } finally {
      setAuthEnviando(false);
    }
  }

  async function criarDesafio(e: FormEvent) {
    e.preventDefault();
    setErroDesafio(null);
    setCriandoDesafio(true);
    try {
      const res = await fetch("/api/challenges", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: novoTitulo.trim() || undefined,
          startNumber: Number(novoInicio),
          endNumber: Number(novoFim),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErroDesafio(data.error ?? "Não foi possível criar o desafio.");
        return;
      }
      setMostrarNovoDesafio(false);
      setNovoTitulo("");
      await carregar(data.id);
    } finally {
      setCriandoDesafio(false);
    }
  }

  async function ativarDesafio(id: string) {
    const res = await fetch(`/api/challenges/${id}/activate`, { method: "POST" });
    if (res.ok) {
      await carregar(id);
    }
  }

  async function alternarNumero(numero: number) {
    setOcupado(numero);
    try {
      const query = challengeIdAtivo
        ? `?challengeId=${encodeURIComponent(challengeIdAtivo)}`
        : "";
      const res = await fetch(`/api/desafio/${numero}${query}`, { method: "PATCH" });
      if (res.ok) {
        await carregar(challengeIdAtivo);
      }
    } finally {
      setOcupado(null);
    }
  }

  async function gerarCodigoTelegram() {
    setGerandoLink(true);
    try {
      const res = await fetch("/api/telegram/link-code", { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        setLinkTelegram(data);
      }
    } finally {
      setGerandoLink(false);
    }
  }

  const somaPar = resumo ? resumo.inicio + resumo.fim : 134;
  const metade = resumo ? Math.ceil(somaPar / 2) : 67;

  const pendentesSet = useMemo(
    () => new Set(itens.filter((i) => i.status === "PENDENTE").map((i) => i.numero)),
    [itens]
  );

  const parSugerido = itens.find(
    (i) =>
      i.status === "PENDENTE" &&
      i.numero < metade &&
      somaPar - i.numero !== i.numero &&
      pendentesSet.has(somaPar - i.numero)
  );

  const filtrados = itens.filter((item) => {
    if (filtro !== "TODOS" && item.status !== filtro) return false;
    if (busca.trim() !== "" && !String(item.numero).includes(busca.trim())) return false;
    return true;
  });

  if (naoAutenticado) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md items-center p-4">
        <form onSubmit={enviarAuth} className="w-full space-y-4 rounded-2xl border p-6">
          <div>
            <h1 className="text-xl font-bold">Desafio 1-N</h1>
            <p className="text-sm opacity-75">
              {authModo === "login"
                ? "Entre na sua conta para acessar seu painel privado."
                : "Crie sua conta para escolher seu próprio desafio."}
            </p>
          </div>

          {authModo === "register" && (
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Seu nome"
              className="w-full rounded-lg border px-3 py-2 text-sm"
            />
          )}

          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="seu@email.com"
            className="w-full rounded-lg border px-3 py-2 text-sm"
          />

          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Senha (mín. 6 caracteres)"
            className="w-full rounded-lg border px-3 py-2 text-sm"
          />

          {authErro && <p className="text-sm text-rose-500">{authErro}</p>}

          <button
            type="submit"
            disabled={authEnviando}
            className="w-full rounded-lg border px-4 py-2 text-sm font-semibold"
          >
            {authEnviando
              ? "Aguarde..."
              : authModo === "login"
                ? "Entrar"
                : "Criar conta"}
          </button>

          <button
            type="button"
            onClick={() => {
              setAuthErro(null);
              setAuthModo(authModo === "login" ? "register" : "login");
            }}
            className="w-full text-xs opacity-75 underline"
          >
            {authModo === "login"
              ? "Ainda não tem conta? Cadastre-se"
              : "Já tem conta? Fazer login"}
          </button>
        </form>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">
            {resumo?.titulo ?? "Desafio de Poupança"}
          </h1>
          <p className="text-sm opacity-75">
            {resumo
              ? `Intervalo ${resumo.inicio}–${resumo.fim} · Meta: R$ ${resumo.totalAlvo.toLocaleString("pt-BR")} · Pares: R$ ${somaPar}`
              : "Escolha ou crie seu desafio"}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setMostrarNovoDesafio((v) => !v)}
            className="rounded-lg border px-3 py-2 text-sm font-semibold"
          >
            + Novo desafio
          </button>
          <button
            onClick={gerarCodigoTelegram}
            disabled={gerandoLink}
            className="rounded-lg border px-3 py-2 text-sm font-medium"
          >
            {gerandoLink ? "Gerando..." : "Vincular Telegram"}
          </button>
          <button
            onClick={() => carregar(challengeIdAtivo)}
            className="rounded-lg border px-3 py-2 text-sm font-medium hover:opacity-80"
          >
            Atualizar
          </button>
        </div>
      </header>

      {desafios.length > 0 && (
        <section className="flex flex-wrap items-center gap-2 rounded-xl border p-3 text-sm">
          <span className="font-medium">Seus desafios:</span>
          {desafios.map((d) => {
            const ativo = d.id === challengeIdAtivo;
            return (
              <button
                key={d.id}
                onClick={() => (ativo ? carregar(d.id) : ativarDesafio(d.id))}
                className={`rounded-lg border px-3 py-1 text-xs ${
                  ativo ? "font-semibold ring-1" : "opacity-75 hover:opacity-100"
                }`}
              >
                {d.title} ({d.markedCount}/{d.totalCount})
                {d.status === "COMPLETED" ? " · Concluído" : ""}
              </button>
            );
          })}
        </section>
      )}

      {resumo?.status === "COMPLETED" && (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/60 bg-emerald-600/15 p-4 text-sm">
          <div>
            <strong>Desafio concluído!</strong> Todos os {resumo.totalItens} números foram guardados.
          </div>
          <button
            onClick={() => {
              setNovoInicio("1");
              setNovoFim(String(resumo.fim + 17));
              setMostrarNovoDesafio(true);
            }}
            className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
          >
            Iniciar próximo desafio
          </button>
        </section>
      )}

      {mostrarNovoDesafio && (
        <form onSubmit={criarDesafio} className="space-y-3 rounded-xl border p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Criar novo desafio personalizado</h2>
            <button
              type="button"
              onClick={() => setMostrarNovoDesafio(false)}
              className="text-xs opacity-70"
            >
              Fechar
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <input
              type="text"
              value={novoTitulo}
              onChange={(e) => setNovoTitulo(e.target.value)}
              placeholder="Título (ex.: Desafio 1-150)"
              className="rounded-lg border px-3 py-2 text-sm"
            />
            <input
              type="number"
              min={1}
              value={novoInicio}
              onChange={(e) => setNovoInicio(e.target.value)}
              placeholder="Início (ex.: 1)"
              className="rounded-lg border px-3 py-2 text-sm"
            />
            <input
              type="number"
              min={2}
              value={novoFim}
              onChange={(e) => setNovoFim(e.target.value)}
              placeholder="Fim (ex.: 150)"
              className="rounded-lg border px-3 py-2 text-sm"
            />
          </div>

          {erroDesafio && <p className="text-xs text-rose-500">{erroDesafio}</p>}

          <button
            type="submit"
            disabled={criandoDesafio}
            className="rounded-lg border px-4 py-2 text-sm font-semibold"
          >
            {criandoDesafio ? "Criando..." : "Criar e ativar desafio"}
          </button>
        </form>
      )}

      {linkTelegram && (
        <section className="space-y-1 rounded-xl border p-3 text-sm">
          <div className="font-semibold">Código de vínculo do Telegram (válido por 15 min)</div>
          <div className="font-mono text-xs">/start {linkTelegram.code}</div>
          {linkTelegram.deepLink && (
            <a
              href={linkTelegram.deepLink}
              target="_blank"
              rel="noreferrer"
              className="inline-block text-xs underline"
            >
              Abrir no Telegram
            </a>
          )}
        </section>
      )}

      {resumo && (
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border p-3">
            <div className="text-xs opacity-70">Guardado</div>
            <div className="text-lg font-semibold">R$ {resumo.totalGuardado}</div>
          </div>
          <div className="rounded-xl border p-3">
            <div className="text-xs opacity-70">Faltante</div>
            <div className="text-lg font-semibold">R$ {resumo.restante}</div>
          </div>
          <div className="rounded-xl border p-3">
            <div className="text-xs opacity-70">Marcados</div>
            <div className="text-lg font-semibold">
              {resumo.qtdGuardados}/{resumo.totalItens}
            </div>
          </div>
          <div className="rounded-xl border p-3">
            <div className="text-xs opacity-70">Progresso</div>
            <div className="text-lg font-semibold">{resumo.percentual}%</div>
          </div>
        </section>
      )}

      {parSugerido && (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 text-sm">
          <span>
            Sugestão de par (R$ {somaPar}): <strong>{parSugerido.numero}</strong> +{" "}
            <strong>{somaPar - parSugerido.numero}</strong>
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => alternarNumero(parSugerido.numero)}
              className="rounded-md border px-2.5 py-1 text-xs font-medium"
            >
              Marcar {parSugerido.numero}
            </button>
            <button
              onClick={() => alternarNumero(somaPar - parSugerido.numero)}
              className="rounded-md border px-2.5 py-1 text-xs font-medium"
            >
              Marcar {somaPar - parSugerido.numero}
            </button>
          </div>
        </section>
      )}

      <section className="flex flex-wrap gap-2">
        {(["TODOS", "PENDENTE", "GUARDADO"] as const).map((estado) => (
          <button
            key={estado}
            onClick={() => setFiltro(estado)}
            className={`rounded-lg border px-3 py-1.5 text-sm ${
              filtro === estado ? "font-semibold ring-1" : "opacity-75"
            }`}
          >
            {estado === "TODOS" ? "Todos" : estado === "PENDENTE" ? "Pendentes" : "Guardados"}
          </button>
        ))}
        <input
          type="number"
          min={resumo?.inicio ?? 1}
          max={resumo?.fim ?? 1000}
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar nº..."
          className="rounded-lg border px-3 py-1.5 text-sm"
        />
      </section>

      {carregando ? (
        <p className="text-sm opacity-75">Carregando números do desafio...</p>
      ) : (
        <section className="grid grid-cols-4 gap-2 sm:grid-cols-7 md:grid-cols-10">
          {filtrados.map((item) => {
            const guardado = item.status === "GUARDADO";
            return (
              <button
                key={item.numero}
                disabled={ocupado === item.numero}
                onClick={() => alternarNumero(item.numero)}
                className={`rounded-lg border p-2 text-center transition ${
                  guardado
                    ? "border-emerald-500 bg-emerald-600/20 font-semibold"
                    : "hover:opacity-80"
                }`}
              >
                <div className="text-sm">{item.numero}</div>
                <div className="text-[10px] opacity-75">R$ {item.valor}</div>
              </button>
            );
          })}
        </section>
      )}
    </main>
  );
}