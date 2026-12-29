"use client";

import confetti from "canvas-confetti";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";

type ItemDesafio = {
  numero: number;
  valor: number;
  status: "PENDENTE" | "GUARDADO";
  markedAt?: string | null;
};

type DepositoHistorico = {
  numero: number;
  valor: number;
  markedAt: string | null;
};

type ResumoDesafio = {
  challengeId?: string;
  titulo?: string;
  inicio?: number;
  fim?: number;
  status?: "ACTIVE" | "COMPLETED" | "ARCHIVED";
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

type ToastState = {
  id: number;
  texto: string;
  tipo: "ok" | "info";
  acao?: "movimento";
} | null;

type DadosCelebracao = {
  challengeId: string;
  titulo: string;
  inicio: number;
  fim: number;
  totalGuardado: number;
};

type Usuario = {
  id: string;
  name: string | null;
  email: string;
  telegramLinked: boolean;
};

export default function HomePage() {
  const [naoAutenticado, setNaoAutenticado] = useState(false);
  const [authModo, setAuthModo] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [authErro, setAuthErro] = useState<string | null>(null);
  const [authEnviando, setAuthEnviando] = useState(false);
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [saindo, setSaindo] = useState(false);
  const [menuPerfilAberto, setMenuPerfilAberto] = useState(false);
  const menuPerfilRef = useRef<HTMLDivElement>(null);
  const [editandoPerfil, setEditandoPerfil] = useState(false);
  const [editNome, setEditNome] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [senhaAtual, setSenhaAtual] = useState("");
  const [novaSenha, setNovaSenha] = useState("");
  const [salvandoPerfil, setSalvandoPerfil] = useState(false);
  const [erroPerfil, setErroPerfil] = useState<string | null>(null);
  const [mostrarSenhaAtual, setMostrarSenhaAtual] = useState(false);
  const [mostrarNovaSenha, setMostrarNovaSenha] = useState(false);

  const [desafios, setDesafios] = useState<DesafioResumoLista[]>([]);
  const [challengeIdAtivo, setChallengeIdAtivo] = useState("");
  const [itens, setItens] = useState<ItemDesafio[]>([]);
  const [historico, setHistorico] = useState<DepositoHistorico[]>([]);
  const [mostrarHistorico, setMostrarHistorico] = useState(false);
  const [resumo, setResumo] = useState<ResumoDesafio | null>(null);
  const [filtro, setFiltro] = useState<"TODOS" | "PENDENTE" | "GUARDADO">("TODOS");
  const [busca, setBusca] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [ocupado, setOcupado] = useState<number | null>(null);
  const [ultimoMarcado, setUltimoMarcado] = useState<number | null>(null);
  const [toast, setToast] = useState<ToastState>(null);
  const [ultimoMovimento, setUltimoMovimento] = useState<{
    numero: number;
    novoStatus: boolean;
    titulo?: string;
  } | null>(null);
  const [modalCelebracaoAberto, setModalCelebracaoAberto] = useState(false);
  const [dadosCelebracao, setDadosCelebracao] = useState<DadosCelebracao | null>(null);
  const celebratedChallengeIdsRef = useRef(new Set<string>());
  const previousStatusByChallengeRef = useRef(new Map<string, string>());

  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [editTitulo, setEditTitulo] = useState("");
  const [editInicio, setEditInicio] = useState("1");
  const [editFim, setEditFim] = useState("150");
  const [salvandoEdicao, setSalvandoEdicao] = useState(false);
  const [erroEdicao, setErroEdicao] = useState<string | null>(null);
  const [excluindoId, setExcluindoId] = useState<string | null>(null);

  const [mostrarNovoDesafio, setMostrarNovoDesafio] = useState(false);
  const [novoTitulo, setNovoTitulo] = useState("");
  const [novoInicio, setNovoInicio] = useState("1");
  const [novoFim, setNovoFim] = useState("150");
  const [criandoDesafio, setCriandoDesafio] = useState(false);
  const [erroDesafio, setErroDesafio] = useState<string | null>(null);

  const [linkTelegram, setLinkTelegram] = useState<LinkTelegram | null>(null);
  const [gerandoLink, setGerandoLink] = useState(false);

  function dispararToast(
    texto: string,
    tipo: "ok" | "info" = "ok",
    acao?: "movimento"
  ) {
    const id = Date.now();
    setToast({ id, texto, tipo, acao });
    window.setTimeout(() => {
      setToast((atual) => (atual?.id === id ? null : atual));
    }, 2600);
  }

  async function carregar(selectedId?: string) {
    setCarregando(true);
    try {
      const listaRes = await fetch("/api/challenges", { cache: "no-store" });
      if (listaRes.status === 401) {
        setNaoAutenticado(true);
        return;
      }
      setNaoAutenticado(false);

      const meRes = await fetch("/api/auth/me", { cache: "no-store" });
      if (meRes.status === 401) {
        setUsuario(null);
        setNaoAutenticado(true);
        return;
      }
      if (!meRes.ok) {
        setUsuario(null);
        return;
      }
      const meData = await meRes.json();
      setUsuario(meData.user ?? null);

      let lista: DesafioResumoLista[] = [];
      if (listaRes.ok) {
        const listaData = await listaRes.json();
        lista = listaData.challenges ?? [];
        setDesafios(lista);
      }

      const alvoId =
        selectedId !== undefined
          ? selectedId
          : challengeIdAtivo ||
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
      setHistorico(data.historico ?? []);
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

  useEffect(() => {
    const challengeId = resumo?.challengeId;
    const status = resumo?.status;
    if (!challengeId || !status) return;

    const previousStatus = previousStatusByChallengeRef.current.get(challengeId);
    if (previousStatus === undefined) {
      previousStatusByChallengeRef.current.set(challengeId, status);
      return;
    }
    if (
      previousStatus !== "COMPLETED" &&
      status === "COMPLETED" &&
      !celebratedChallengeIdsRef.current.has(challengeId)
    ) {
      celebrarConclusao(challengeId, criarDadosCelebracao(challengeId));
    }
    previousStatusByChallengeRef.current.set(challengeId, status);
  }, [resumo?.challengeId, resumo?.status]);

  useEffect(() => {
    function fecharMenu(event: MouseEvent) {
      if (
        menuPerfilRef.current &&
        !menuPerfilRef.current.contains(event.target as Node)
      ) {
        setMenuPerfilAberto(false);
      }
    }
    function fecharComEsc(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuPerfilAberto(false);
        setEditandoPerfil(false);
      }
    }
    document.addEventListener("mousedown", fecharMenu);
    document.addEventListener("keydown", fecharComEsc);
    return () => {
      document.removeEventListener("mousedown", fecharMenu);
      document.removeEventListener("keydown", fecharComEsc);
    };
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

  async function sair() {
    setSaindo(true);
    try {
      const res = await fetch("/api/auth/logout", { method: "POST" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        dispararToast(data.error ?? "Não foi possível sair.", "info");
        return;
      }

      setUsuario(null);
      setDesafios([]);
      setChallengeIdAtivo("");
      setItens([]);
      setResumo(null);
      setLinkTelegram(null);
      setNaoAutenticado(true);
    } catch (err) {
      console.error("Erro ao sair:", err);
      dispararToast("Não foi possível sair.", "info");
    } finally {
      setSaindo(false);
    }
  }

  function criarDadosCelebracao(challengeId: string): DadosCelebracao {
    const totalAlvo = resumo?.totalAlvo ?? itens.reduce((acc, item) => acc + item.valor, 0);
    return {
      challengeId,
      titulo: resumo?.titulo ?? "Desafio",
      inicio: resumo?.inicio ?? itens[0]?.numero ?? 1,
      fim: resumo?.fim ?? itens[itens.length - 1]?.numero ?? 133,
      totalGuardado: totalAlvo,
    };
  }

  function dispararFogos() {
    const colors = ["#34d399", "#22d3ee", "#facc15", "#ffffff"];
    const duration = 2500;
    const end = Date.now() + duration;
    const interval = window.setInterval(() => {
      if (Date.now() > end) {
        window.clearInterval(interval);
        return;
      }
      confetti({
        particleCount: 8,
        angle: 60,
        spread: 55,
        origin: { x: 0, y: 0.65 },
        colors,
      });
      confetti({
        particleCount: 8,
        angle: 120,
        spread: 55,
        origin: { x: 1, y: 0.65 },
        colors,
      });
    }, 180);
  }

  function celebrarConclusao(challengeId: string, dados?: DadosCelebracao) {
    if (!challengeId || celebratedChallengeIdsRef.current.has(challengeId)) return;
    celebratedChallengeIdsRef.current.add(challengeId);
    setDadosCelebracao(dados ?? criarDadosCelebracao(challengeId));
    setModalCelebracaoAberto(true);
    dispararFogos();
  }

  function abrirCelebracaoAtual() {
    const challengeId = resumo?.challengeId || challengeIdAtivo;
    if (!challengeId) return;
    setDadosCelebracao(criarDadosCelebracao(challengeId));
    setModalCelebracaoAberto(true);
    dispararFogos();
  }

  function abrirEdicaoPerfil() {
    setEditNome(usuario?.name ?? "");
    setEditEmail(usuario?.email ?? "");
    setSenhaAtual("");
    setNovaSenha("");
    setErroPerfil(null);
    setEditandoPerfil(true);
  }

  async function salvarPerfil(e: FormEvent) {
    e.preventDefault();
    setErroPerfil(null);
    setSalvandoPerfil(true);
    try {
      const body: {
        name: string;
        email: string;
        currentPassword?: string;
        newPassword?: string;
      } = {
        name: editNome,
        email: editEmail,
      };
      if (senhaAtual || novaSenha) {
        body.currentPassword = senhaAtual;
        body.newPassword = novaSenha;
      }

      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setErroPerfil(data.error ?? "Não foi possível editar o perfil.");
        return;
      }

      setUsuario(data.user ?? null);
      setEditandoPerfil(false);
      setSenhaAtual("");
      setNovaSenha("");
      dispararToast("Perfil atualizado!", "info");
    } catch (err) {
      console.error("Erro ao editar perfil:", err);
      setErroPerfil("Não foi possível editar o perfil.");
    } finally {
      setSalvandoPerfil(false);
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
      dispararToast("Novo desafio criado e ativado!");
      await carregar(data.id);
    } finally {
      setCriandoDesafio(false);
    }
  }

  async function ativarDesafio(id: string) {
    const res = await fetch(`/api/challenges/${id}/activate`, { method: "POST" });
    if (res.ok) {
      dispararToast("Desafio ativo alterado.", "info");
      await carregar(id);
    }
  }

  function abrirEdicao(desafio: DesafioResumoLista) {
    setEditandoId(desafio.id);
    setEditTitulo(desafio.title);
    setEditInicio(String(desafio.startNumber));
    setEditFim(String(desafio.endNumber));
    setErroEdicao(null);
  }

  async function salvarEdicao(e: FormEvent) {
    e.preventDefault();
    if (!editandoId) return;
    setErroEdicao(null);
    setSalvandoEdicao(true);
    try {
      const res = await fetch(`/api/challenges/${editandoId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editTitulo.trim(),
          startNumber: Number(editInicio),
          endNumber: Number(editFim),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErroEdicao(data.error ?? "Não foi possível editar o desafio.");
        return;
      }
      setEditandoId(null);
      dispararToast("Desafio atualizado!", "info");
      await carregar(editandoId);
    } finally {
      setSalvandoEdicao(false);
    }
  }

  async function excluirDesafio(desafio: DesafioResumoLista) {
    const confirmado = window.confirm(
      `Excluir "${desafio.title}" (${desafio.startNumber}–${desafio.endNumber})? Esta ação apaga os lançamentos desse ciclo.`
    );
    if (!confirmado) return;

    setExcluindoId(desafio.id);
    try {
      const res = await fetch(`/api/challenges/${desafio.id}`, {
        method: "DELETE",
        cache: "no-store",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        dispararToast(data.error ?? "Não foi possível excluir o desafio.", "info");
        return;
      }

      dispararToast(`"${desafio.title}" excluído.`, "info");
      if (desafio.id === challengeIdAtivo) {
        setChallengeIdAtivo("");
        setItens([]);
        setResumo(null);
        await carregar("");
      } else {
        await carregar(challengeIdAtivo);
      }
    } finally {
      setExcluindoId(null);
    }
  }

  async function alternarNumero(numero: number) {
    const itemAtual = itens.find((i) => i.numero === numero);
    const vaiGuardar = itemAtual?.status !== "GUARDADO";
    const vaiCompletar =
      Boolean(itemAtual) &&
      vaiGuardar &&
      itens.every((i) => i.numero === numero || i.status === "GUARDADO");

    // Atualização otimista para resposta instantânea
    setOcupado(numero);
    setItens((prev) =>
      prev.map((i) =>
        i.numero === numero ? { ...i, status: vaiGuardar ? "GUARDADO" : "PENDENTE" } : i
      )
    );

    try {
      const query = challengeIdAtivo
        ? `?challengeId=${encodeURIComponent(challengeIdAtivo)}`
        : "";
      const res = await fetch(`/api/desafio/${numero}${query}`, { method: "PATCH" });
      if (res.ok) {
        setUltimoMovimento({
          numero,
          novoStatus: vaiGuardar,
          titulo: resumo?.titulo,
        });
        if (vaiGuardar) {
          setUltimoMarcado(numero);
          dispararToast(
            `Nº ${numero} guardado (R$ ${itemAtual?.valor ?? numero})`,
            "ok",
            "movimento"
          );
          window.setTimeout(() => setUltimoMarcado((v) => (v === numero ? null : v)), 700);
        } else {
          dispararToast(
            `Nº ${numero} voltou para pendente`,
            "info",
            "movimento"
          );
        }
        await carregar(challengeIdAtivo);
        if (vaiCompletar) {
          const challengeId = challengeIdAtivo || resumo?.challengeId || "";
          if (challengeId) {
            celebrarConclusao(challengeId, {
              challengeId,
              titulo: resumo?.titulo ?? "Desafio",
              inicio: resumo?.inicio ?? itens[0]?.numero ?? 1,
              fim: resumo?.fim ?? itens[itens.length - 1]?.numero ?? 133,
              totalGuardado:
                resumo?.totalAlvo ??
                itens.reduce((acc, item) => acc + item.valor, 0),
            });
          }
        }

      } else {
        await carregar(challengeIdAtivo);
      }
    } finally {
      setOcupado(null);
    }
  }

  async function desfazerUltimoMovimento() {
    if (!ultimoMovimento) return;
    const numero = ultimoMovimento.numero;
    await alternarNumero(numero);
    setUltimoMovimento(null);
    dispararToast("Ação desfeita.", "info");
  }

  async function sortearPendente() {
    const pendentes = itens.filter((i) => i.status === "PENDENTE");
    if (pendentes.length === 0) return;
    const escolhido = pendentes[Math.floor(Math.random() * pendentes.length)];
    setBusca(String(escolhido.numero));
    setFiltro("PENDENTE");
    dispararToast(`Sorteado: nº ${escolhido.numero} (R$ ${escolhido.valor})`, "info");
  }

  async function gerarCodigoTelegram() {
    setGerandoLink(true);
    try {
      const res = await fetch("/api/telegram/link-code", { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        setLinkTelegram(data);
        dispararToast("Código de vínculo gerado!", "info");
      }
    } finally {
      setGerandoLink(false);
    }
  }

  const inicio = resumo?.inicio ?? itens[0]?.numero ?? 1;
  const fim = resumo?.fim ?? itens[itens.length - 1]?.numero ?? 133;
  const somaPar = inicio + fim;
  const metade = Math.ceil(somaPar / 2);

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

  const percentual = resumo?.percentual ?? 0;
  const mensal = itens.reduce<Record<string, number>>((acc, item) => {
    if (item.status !== "GUARDADO" || !item.markedAt) return acc;
    const mes = item.markedAt.slice(0, 7);
    acc[mes] = (acc[mes] ?? 0) + item.valor;
    return acc;
  }, {});
  const meses = Object.entries(mensal).sort(([a], [b]) => a.localeCompare(b));
  const maxMes = Math.max(...meses.map(([, valor]) => valor), 1);
  const inicialPerfil = (
    usuario?.name?.trim() ||
    usuario?.email ||
    "?"
  ).charAt(0).toUpperCase();

  if (naoAutenticado) {
    return (
      <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#07090f] p-4 text-slate-100 sm:p-6">
        <div className="pointer-events-none absolute -top-32 left-1/2 h-80 w-80 -translate-x-1/2 rounded-full bg-emerald-500/15 blur-3xl" />
        <div className="pointer-events-none absolute right-[-8rem] bottom-[-8rem] h-80 w-80 rounded-full bg-cyan-500/10 blur-3xl" />

        <div className="relative w-full max-w-5xl lg:grid lg:grid-cols-[1fr_0.82fr] lg:items-center lg:gap-14">
          <section className="hidden lg:block">
            <div className="mb-7 flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-cyan-400 text-xl font-black text-slate-950 shadow-[0_0_28px_rgba(52,211,153,0.28)]">
                1
              </div>
              <div>
                <span className="inline-flex rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                  Poupança inteligente
                </span>
                <h1 className="mt-2 text-4xl font-bold tracking-tight">Desafio 1–N</h1>
              </div>
            </div>
            <p className="max-w-xl text-lg leading-relaxed text-slate-300">
              Transforme metas de poupança em ciclos personalizados, acompanhe cada valor guardado e mantenha seu progresso conectado.
            </p>
            <div className="mt-8 grid gap-3">
              {[
                ["Ciclos personalizados", "Crie desafios com qualquer intervalo de números."],
                ["Pares complementares", "Receba sugestões inteligentes para completar pares."],
                ["Telegram sincronizado", "Vincule sua conta e marque valores pelo bot."],
              ].map(([titulo, descricao]) => (
                <div key={titulo} className="flex gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4 backdrop-blur">
                  <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400" />
                  <div>
                    <div className="text-sm font-semibold text-slate-100">{titulo}</div>
                    <div className="mt-0.5 text-xs leading-relaxed text-slate-400">{descricao}</div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <form
            onSubmit={enviarAuth}
            className="relative mx-auto w-full max-w-md space-y-5 rounded-3xl border border-white/10 bg-slate-950/70 p-6 shadow-2xl shadow-emerald-950/20 backdrop-blur-xl sm:p-7"
          >
            <div className="space-y-3">
              <div className="flex items-center gap-3 lg:hidden">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-cyan-400 text-lg font-black text-slate-950 shadow-[0_0_24px_rgba(52,211,153,0.25)]">
                  1
                </div>
                <div>
                  <span className="inline-flex rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-0.5 text-[10px] font-medium text-emerald-300">
                    Poupança inteligente
                  </span>
                  <h1 className="mt-1 text-xl font-bold tracking-tight">Desafio 1–N</h1>
                </div>
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">
                  {authModo === "login" ? "Bem-vindo de volta" : "Crie sua conta"}
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  {authModo === "login"
                    ? "Entre para acessar seu painel e seu Telegram vinculado."
                    : "Comece agora e monte seu próprio desafio."}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 rounded-xl border border-white/10 bg-white/[0.03] p-1">
              <button
                type="button"
                onClick={() => {
                  setAuthErro(null);
                  setAuthModo("login");
                }}
                className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${
                  authModo === "login"
                    ? "bg-emerald-400/15 text-emerald-200 shadow-sm"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Entrar
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthErro(null);
                  setAuthModo("register");
                }}
                className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${
                  authModo === "register"
                    ? "bg-emerald-400/15 text-emerald-200 shadow-sm"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Criar conta
              </button>
            </div>

            {authModo === "register" && (
              <div className="space-y-1.5">
                <label htmlFor="auth-name" className="text-xs font-medium text-slate-300">Nome</label>
                <input
                  id="auth-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Seu nome"
                  className="w-full rounded-xl border border-white/10 bg-slate-950/80 px-3.5 py-2.5 text-sm outline-none transition placeholder:text-slate-600 focus:border-emerald-400/70 focus:ring-2 focus:ring-emerald-400/15"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="auth-email" className="text-xs font-medium text-slate-300">E-mail</label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
                className="w-full rounded-xl border border-white/10 bg-slate-950/80 px-3.5 py-2.5 text-sm outline-none transition placeholder:text-slate-600 focus:border-emerald-400/70 focus:ring-2 focus:ring-emerald-400/15"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="auth-password" className="text-xs font-medium text-slate-300">Senha</label>
              <div className="relative">
                <input
                  id="auth-password"
                  type={mostrarSenha ? "text" : "password"}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo de 6 caracteres"
                  className="w-full rounded-xl border border-white/10 bg-slate-950/80 px-3.5 py-2.5 pr-20 text-sm outline-none transition placeholder:text-slate-600 focus:border-emerald-400/70 focus:ring-2 focus:ring-emerald-400/15"
                />
                <button
                  type="button"
                  onClick={() => setMostrarSenha((v) => !v)}
                  className="absolute inset-y-0 right-2 my-auto h-8 rounded-lg px-2 text-xs font-medium text-slate-400 transition hover:bg-white/[0.06] hover:text-emerald-300"
                >
                  {mostrarSenha ? "Ocultar" : "Mostrar"}
                </button>
              </div>
            </div>

            {authErro && (
              <div className="rounded-xl border border-rose-400/20 bg-rose-500/10 px-3.5 py-3 text-sm text-rose-200">
                {authErro}
              </div>
            )}

            <button
              type="submit"
              disabled={authEnviando}
              className="w-full rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 px-4 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:brightness-110 active:scale-[0.99] disabled:opacity-60"
            >
              {authEnviando ? "Aguarde..." : authModo === "login" ? "Entrar" : "Criar conta"}
            </button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#07090f] text-slate-100">
      {/* Glow ambiente */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/4 h-96 w-96 rounded-full bg-emerald-500/12 blur-[120px]" />
        <div className="absolute top-1/3 right-0 h-80 w-80 rounded-full bg-cyan-500/10 blur-[120px]" />
      </div>

      {/* Toast flutuante */}
      {toast && (
        <div className="fixed right-4 bottom-5 z-50 flex items-center gap-2 rounded-2xl border border-emerald-400/30 bg-slate-900/90 px-4 py-2.5 text-sm font-medium text-emerald-200 shadow-2xl backdrop-blur-md animate-bounce">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          {toast.texto}
          {toast.acao === "movimento" && ultimoMovimento && (
            <button
              type="button"
              onClick={desfazerUltimoMovimento}
              className="rounded-lg border border-emerald-300/25 bg-emerald-400/10 px-2 py-1 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-400/20"
            >
              Desfazer
            </button>
          )}
        </div>
      )}

      {modalCelebracaoAberto && dadosCelebracao && (
        <>
          <style>{`
            @keyframes celebrationIn {
              from { opacity: 0; transform: scale(.94) translateY(12px); }
              to { opacity: 1; transform: scale(1) translateY(0); }
            }
          `}</style>
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) setModalCelebracaoAberto(false);
            }}
          >
          <div
            className="w-full max-w-md rounded-3xl border border-emerald-400/25 bg-slate-950/95 p-6 text-center shadow-2xl shadow-emerald-950/40 backdrop-blur-xl"
            style={{ animation: "celebrationIn .35s ease-out" }}
          >
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-emerald-400 to-cyan-400 text-4xl shadow-[0_0_35px_rgba(52,211,153,0.35)] animate-bounce">
              🏆
            </div>
            <h2 className="mt-5 text-2xl font-bold text-white">
              Parabéns! Desafio concluído!
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              Você guardou todos os números deste ciclo.
            </p>
            <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-left">
              <div className="font-semibold text-emerald-200">{dadosCelebracao.titulo}</div>
              <div className="mt-2 grid grid-cols-2 gap-2 text-xs text-slate-400">
                <div>
                  Intervalo
                  <div className="mt-0.5 text-sm font-semibold text-slate-200">
                    {dadosCelebracao.inicio}–{dadosCelebracao.fim}
                  </div>
                </div>
                <div>
                  Total guardado
                  <div className="mt-0.5 text-sm font-semibold text-slate-200">
                    R$ {dadosCelebracao.totalGuardado.toLocaleString("pt-BR")}
                  </div>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setModalCelebracaoAberto(false);
                setNovoInicio(String(dadosCelebracao.fim + 1));
                setNovoFim(String(dadosCelebracao.fim + 17));
                setMostrarNovoDesafio(true);
              }}
              className="mt-5 w-full rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 px-4 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:brightness-110"
            >
              Iniciar próximo desafio
            </button>
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={() => setModalCelebracaoAberto(false)}
                className="flex-1 rounded-xl border border-white/10 px-4 py-2 text-sm text-slate-300 transition hover:bg-white/[0.06] hover:text-white"
              >
                Fechar
              </button>
              <button
                type="button"
                onClick={dispararFogos}
                className="flex-1 rounded-xl border border-amber-400/20 bg-amber-400/10 px-4 py-2 text-sm text-amber-200 transition hover:bg-amber-400/15"
              >
                Soltar mais fogos
              </button>
            </div>
          </div>
          </div>
        </>
      )}

      <div className="relative mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6">
        {/* Header */}
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs text-slate-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399]" />
              Intervalo {inicio}–{fim} · Pares de R$ {somaPar}
            </div>
            <h1 className="bg-gradient-to-r from-white via-slate-100 to-emerald-200 bg-clip-text text-3xl font-bold tracking-tight text-transparent">
              {resumo?.titulo ?? "Desafio de Poupança"}
            </h1>
            <p className="text-sm text-slate-400">
              Meta total: R$ {(resumo?.totalAlvo ?? 0).toLocaleString("pt-BR")}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setMostrarNovoDesafio((v) => !v)}
              className="rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 px-3.5 py-2 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:brightness-110 active:scale-95"
            >
              + Novo desafio
            </button>
            <button
              onClick={gerarCodigoTelegram}
              disabled={gerandoLink}
              className="rounded-xl border border-white/15 bg-white/[0.05] px-3.5 py-2 text-sm font-medium backdrop-blur transition hover:border-cyan-400/50 hover:bg-cyan-500/10 active:scale-95"
            >
              {gerandoLink ? "Gerando..." : "Vincular Telegram"}
            </button>
            <button
              onClick={() => carregar(challengeIdAtivo)}
              className="rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2 text-sm font-medium text-slate-300 transition hover:bg-white/[0.08] active:scale-95"
            >
              Atualizar
            </button>
            {usuario && (
              <div ref={menuPerfilRef} className="relative">
                <button
                  type="button"
                  onClick={() => setMenuPerfilAberto((v) => !v)}
                  className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] py-1.5 pr-2.5 pl-2 shadow-lg shadow-black/10 backdrop-blur transition hover:border-white/20 hover:bg-white/[0.07]"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-cyan-400 text-sm font-bold text-slate-950 shadow-[0_0_18px_rgba(52,211,153,0.28)]">
                    {inicialPerfil}
                  </div>
                  <div className="min-w-0 text-left leading-tight">
                    <div className="max-w-36 truncate text-sm font-semibold text-slate-100">
                      {usuario.name?.trim() || usuario.email}
                    </div>
                    <div className="flex max-w-36 items-center gap-1.5 truncate text-[10px] text-slate-400">
                      {usuario.telegramLinked && (
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                      )}
                      {usuario.telegramLinked ? "Telegram vinculado" : usuario.email}
                    </div>
                  </div>
                  <span className={`text-xs text-slate-500 transition ${menuPerfilAberto ? "rotate-180" : ""}`}>⌄</span>
                </button>

                {menuPerfilAberto && (
                  <div className="absolute top-full right-0 z-40 mt-2 w-72 overflow-hidden rounded-2xl border border-white/10 bg-slate-900/95 shadow-2xl backdrop-blur-xl">
                    <div className="border-b border-white/[0.08] px-4 py-3">
                      <div className="truncate text-sm font-semibold text-white">
                        {usuario.name?.trim() || usuario.email}
                      </div>
                      <div className="truncate text-xs text-slate-400">{usuario.email}</div>
                    </div>
                    <div className="p-2">
                      <button
                        type="button"
                        onClick={() => {
                          setMenuPerfilAberto(false);
                          abrirEdicaoPerfil();
                        }}
                        className="w-full rounded-xl px-3 py-2 text-left text-sm text-slate-200 transition hover:bg-cyan-500/10 hover:text-cyan-200"
                      >
                        Editar perfil
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMenuPerfilAberto(false);
                          gerarCodigoTelegram();
                        }}
                        disabled={gerandoLink}
                        className="w-full rounded-xl px-3 py-2 text-left text-sm text-slate-200 transition hover:bg-cyan-500/10 hover:text-cyan-200 disabled:opacity-50"
                      >
                        {gerandoLink ? "Gerando código..." : "Vincular Telegram"}
                      </button>
                    </div>
                    <div className="border-t border-white/[0.08] p-2">
                      <button
                        type="button"
                        onClick={() => {
                          setMenuPerfilAberto(false);
                          sair();
                        }}
                        disabled={saindo}
                        className="w-full rounded-xl px-3 py-2 text-left text-sm text-rose-300 transition hover:bg-rose-500/10 hover:text-rose-200 disabled:opacity-50"
                      >
                        {saindo ? "Saindo..." : "Sair"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </header>

        {editandoPerfil && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) setEditandoPerfil(false);
            }}
          >
            <form
              onSubmit={salvarPerfil}
              className="w-full max-w-lg space-y-5 rounded-3xl border border-white/10 bg-slate-950/95 p-6 shadow-2xl backdrop-blur-xl"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold text-white">Editar perfil</h2>
                  <p className="text-xs text-slate-400">Atualize seus dados pessoais e senha.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditandoPerfil(false)}
                  className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 text-lg text-slate-400 transition hover:bg-white/[0.06] hover:text-white"
                  aria-label="Fechar"
                >
                  ×
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="profile-name" className="text-xs font-medium text-slate-300">Nome</label>
                  <input
                    id="profile-name"
                    type="text"
                    value={editNome}
                    onChange={(e) => setEditNome(e.target.value)}
                    placeholder="Seu nome"
                    className="w-full rounded-xl border border-white/10 bg-slate-950/80 px-3 py-2.5 text-sm outline-none transition focus:border-cyan-400/70 focus:ring-2 focus:ring-cyan-400/15"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="profile-email" className="text-xs font-medium text-slate-300">E-mail</label>
                  <input
                    id="profile-email"
                    type="email"
                    required
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    placeholder="seu@email.com"
                    className="w-full rounded-xl border border-white/10 bg-slate-950/80 px-3 py-2.5 text-sm outline-none transition focus:border-cyan-400/70 focus:ring-2 focus:ring-cyan-400/15"
                  />
                </div>
              </div>

              <div className="border-t border-white/[0.08] pt-4">
                <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Alterar senha — opcional
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label htmlFor="profile-current-password" className="text-xs font-medium text-slate-300">Senha atual</label>
                    <div className="relative">
                      <input
                        id="profile-current-password"
                        type={mostrarSenhaAtual ? "text" : "password"}
                        value={senhaAtual}
                        onChange={(e) => setSenhaAtual(e.target.value)}
                        className="w-full rounded-xl border border-white/10 bg-slate-950/80 px-3 py-2.5 pr-20 text-sm outline-none transition focus:border-cyan-400/70 focus:ring-2 focus:ring-cyan-400/15"
                      />
                      <button
                        type="button"
                        onClick={() => setMostrarSenhaAtual((v) => !v)}
                        className="absolute inset-y-0 right-2 my-auto h-8 rounded-lg px-2 text-xs text-slate-400 hover:bg-white/[0.06] hover:text-cyan-300"
                      >
                        {mostrarSenhaAtual ? "Ocultar" : "Mostrar"}
                      </button>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="profile-new-password" className="text-xs font-medium text-slate-300">Nova senha (mín. 6 caracteres)</label>
                    <div className="relative">
                      <input
                        id="profile-new-password"
                        type={mostrarNovaSenha ? "text" : "password"}
                        minLength={6}
                        value={novaSenha}
                        onChange={(e) => setNovaSenha(e.target.value)}
                        className="w-full rounded-xl border border-white/10 bg-slate-950/80 px-3 py-2.5 pr-20 text-sm outline-none transition focus:border-cyan-400/70 focus:ring-2 focus:ring-cyan-400/15"
                      />
                      <button
                        type="button"
                        onClick={() => setMostrarNovaSenha((v) => !v)}
                        className="absolute inset-y-0 right-2 my-auto h-8 rounded-lg px-2 text-xs text-slate-400 hover:bg-white/[0.06] hover:text-cyan-300"
                      >
                        {mostrarNovaSenha ? "Ocultar" : "Mostrar"}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {erroPerfil && (
                <div className="rounded-xl border border-rose-400/20 bg-rose-500/10 px-3 py-2.5 text-sm text-rose-200">
                  {erroPerfil}
                </div>
              )}

              <div className="flex justify-end gap-2 border-t border-white/[0.08] pt-4">
                <button
                  type="button"
                  onClick={() => setEditandoPerfil(false)}
                  className="rounded-xl border border-white/10 px-4 py-2 text-sm text-slate-300 transition hover:bg-white/[0.06] hover:text-white"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvandoPerfil}
                  className="rounded-xl bg-cyan-400 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:brightness-110 disabled:opacity-50"
                >
                  {salvandoPerfil ? "Salvando..." : "Salvar perfil"}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Seletor de desafios */}
        {desafios.length > 0 && (
          <section className="flex flex-wrap items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] p-3 backdrop-blur">
            <span className="px-1 text-xs font-medium text-slate-400">Ciclos:</span>
            {desafios.map((d) => {
              const ativo = d.id === challengeIdAtivo;
              return (
                <div
                  key={d.id}
                  className={`flex items-center rounded-xl border ${
                    ativo
                      ? "border-emerald-400/60 bg-emerald-500/15 shadow-[0_0_20px_rgba(16,185,129,0.18)]"
                      : "border-white/10 bg-white/[0.02]"
                  }`}
                >
                  <button
                    onClick={() => (ativo ? carregar(d.id) : ativarDesafio(d.id))}
                    className={`px-3 py-1.5 text-xs transition ${
                      ativo
                        ? "font-semibold text-emerald-200"
                        : "text-slate-300 hover:text-white"
                    }`}
                  >
                    {d.title} · {d.markedCount}/{d.totalCount}
                    {d.status === "COMPLETED" ? " ✓" : ""}
                  </button>
                  <button
                    type="button"
                    onClick={() => abrirEdicao(d)}
                    title="Editar desafio"
                    className="border-l border-white/10 px-2 py-1.5 text-xs text-slate-400 hover:text-cyan-300"
                  >
                    ✎
                  </button>
                  <button
                    type="button"
                    disabled={excluindoId === d.id}
                    onClick={() => excluirDesafio(d)}
                    title="Excluir desafio"
                    className="border-l border-white/10 px-2 py-1.5 text-xs text-slate-400 hover:text-rose-300 disabled:opacity-50"
                  >
                    ×
                  </button>
                </div>
              );
            })}
          </section>
        )}

        {editandoId && (
          <form
            onSubmit={salvarEdicao}
            className="space-y-3 rounded-2xl border border-cyan-400/25 bg-slate-900/70 p-4 backdrop-blur-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-cyan-200">Editar desafio</h2>
              <button
                type="button"
                onClick={() => setEditandoId(null)}
                className="text-xs text-slate-400 hover:text-white"
              >
                Fechar
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <input
                type="text"
                value={editTitulo}
                onChange={(e) => setEditTitulo(e.target.value)}
                placeholder="Título"
                className="rounded-xl border border-white/10 bg-slate-950/80 px-3 py-2 text-sm outline-none focus:border-cyan-400"
              />
              <input
                type="number"
                min={1}
                value={editInicio}
                onChange={(e) => setEditInicio(e.target.value)}
                placeholder="Início"
                className="rounded-xl border border-white/10 bg-slate-950/80 px-3 py-2 text-sm outline-none focus:border-cyan-400"
              />
              <input
                type="number"
                min={2}
                value={editFim}
                onChange={(e) => setEditFim(e.target.value)}
                placeholder="Fim"
                className="rounded-xl border border-white/10 bg-slate-950/80 px-3 py-2 text-sm outline-none focus:border-cyan-400"
              />
            </div>
            {erroEdicao && <p className="text-xs text-rose-400">{erroEdicao}</p>}
            <button
              type="submit"
              disabled={salvandoEdicao}
              className="rounded-xl bg-cyan-400 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:brightness-110 disabled:opacity-50"
            >
              {salvandoEdicao ? "Salvando..." : "Salvar alterações"}
            </button>
          </form>
        )}

        {/* Banner de conclusão */}
        {resumo?.status === "COMPLETED" && (
          <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-400/40 bg-gradient-to-r from-emerald-500/20 via-teal-500/15 to-cyan-500/15 p-4 shadow-lg shadow-emerald-500/10">
            <div>
              <div className="text-sm font-bold text-emerald-200">
                Ciclo concluído! Todos os {resumo.totalItens} números foram guardados.
              </div>
              <div className="text-xs text-emerald-100/80">
                Pronto para abrir o próximo desafio personalizado.
              </div>
            </div>
            <button
              onClick={() => {
                setNovoInicio("1");
                setNovoFim(String(fim + 17));
                setMostrarNovoDesafio(true);
              }}
              className="rounded-xl bg-emerald-400 px-4 py-2 text-xs font-bold text-slate-950 transition hover:brightness-110"
            >
              Iniciar próximo desafio
            </button>
            <button
              type="button"
              onClick={abrirCelebracaoAtual}
              className="rounded-xl border border-emerald-300/30 bg-emerald-300/10 px-3 py-2 text-xs font-semibold text-emerald-100 transition hover:bg-emerald-300/15"
            >
              Celebrar 🎉
            </button>
          </section>
        )}

        {/* Formulário Novo Desafio */}
        {mostrarNovoDesafio && (
          <form
            onSubmit={criarDesafio}
            className="space-y-3 rounded-2xl border border-emerald-400/25 bg-slate-900/70 p-4 backdrop-blur-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-emerald-200">
                Criar novo desafio personalizado
              </h2>
              <button
                type="button"
                onClick={() => setMostrarNovoDesafio(false)}
                className="text-xs text-slate-400 hover:text-white"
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
                className="rounded-xl border border-white/10 bg-slate-950/80 px-3 py-2 text-sm outline-none focus:border-emerald-400"
              />
              <input
                type="number"
                min={1}
                value={novoInicio}
                onChange={(e) => setNovoInicio(e.target.value)}
                placeholder="Início"
                className="rounded-xl border border-white/10 bg-slate-950/80 px-3 py-2 text-sm outline-none focus:border-emerald-400"
              />
              <input
                type="number"
                min={2}
                value={novoFim}
                onChange={(e) => setNovoFim(e.target.value)}
                placeholder="Fim (ex.: 150)"
                className="rounded-xl border border-white/10 bg-slate-950/80 px-3 py-2 text-sm outline-none focus:border-emerald-400"
              />
            </div>
            {erroDesafio && <p className="text-xs text-rose-400">{erroDesafio}</p>}
            <button
              type="submit"
              disabled={criandoDesafio}
              className="rounded-xl bg-emerald-400 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:brightness-110"
            >
              {criandoDesafio ? "Criando..." : "Criar e ativar desafio"}
            </button>
          </form>
        )}

        {/* Código do Telegram */}
        {linkTelegram && (
          <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cyan-400/30 bg-cyan-500/10 p-4 text-sm backdrop-blur">
            <div>
              <div className="font-semibold text-cyan-200">
                Envie no bot: <span className="font-mono">/start {linkTelegram.code}</span>
              </div>
              <div className="text-xs text-cyan-100/75">Válido por 15 minutos.</div>
            </div>
            {linkTelegram.deepLink && (
              <a
                href={linkTelegram.deepLink}
                target="_blank"
                rel="noreferrer"
                className="rounded-xl bg-cyan-400 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:brightness-110"
              >
                Abrir Telegram
              </a>
            )}
          </section>
        )}

        {/* KPIs + Barra de Progresso */}
        {resumo && (
          <section className="space-y-4 rounded-3xl border border-white/10 bg-white/[0.03] p-4 backdrop-blur sm:p-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.06] p-3.5">
                <div className="text-xs text-emerald-300/80">Guardado</div>
                <div className="mt-1 text-xl font-bold text-white">
                  R$ {resumo.totalGuardado.toLocaleString("pt-BR")}
                </div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-3.5">
                <div className="text-xs text-slate-400">Faltante</div>
                <div className="mt-1 text-xl font-bold text-white">
                  R$ {resumo.restante.toLocaleString("pt-BR")}
                </div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-3.5">
                <div className="text-xs text-slate-400">Marcados</div>
                <div className="mt-1 text-xl font-bold text-white">
                  {resumo.qtdGuardados}/{resumo.totalItens}
                </div>
              </div>
              <div className="rounded-2xl border border-cyan-500/20 bg-cyan-500/[0.06] p-3.5">
                <div className="text-xs text-cyan-300/80">Progresso</div>
                <div className="mt-1 text-xl font-bold text-white">{percentual}%</div>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="h-3 w-full overflow-hidden rounded-full bg-slate-900 ring-1 ring-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400 transition-all duration-700 ease-out"
                  style={{ width: `${Math.min(100, Math.max(0, percentual))}%` }}
                />
              </div>
            </div>
          </section>
        )}

        {/* Sugestão de par + Sortear */}
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm">
          {parSugerido ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-slate-300">
                Par sugerido (R$ {somaPar}):{" "}
                <strong className="text-emerald-300">{parSugerido.numero}</strong> +{" "}
                <strong className="text-emerald-300">{somaPar - parSugerido.numero}</strong>
              </span>
              <button
                onClick={() => alternarNumero(parSugerido.numero)}
                className="rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/25"
              >
                Guardar {parSugerido.numero}
              </button>
              <button
                onClick={() => alternarNumero(somaPar - parSugerido.numero)}
                className="rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/25"
              >
                Guardar {somaPar - parSugerido.numero}
              </button>
            </div>
          ) : (
            <span className="text-slate-400">Sem pares complementares pendentes.</span>
          )}

          <button
            onClick={sortearPendente}
            className="rounded-xl border border-white/15 bg-white/[0.05] px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-amber-400/50 hover:bg-amber-400/10"
          >
            🎲 Sortear pendente
          </button>
        </section>

        {/* Filtros e busca */}
        <section className="flex flex-wrap items-center gap-2">
          {(["TODOS", "PENDENTE", "GUARDADO"] as const).map((estado) => (
            <button
              key={estado}
              onClick={() => setFiltro(estado)}
              className={`rounded-xl border px-3.5 py-1.5 text-sm transition ${
                filtro === estado
                  ? "border-emerald-400/60 bg-emerald-500/15 font-semibold text-emerald-200"
                  : "border-white/10 bg-white/[0.02] text-slate-400 hover:text-white"
              }`}
            >
              {estado === "TODOS" ? "Todos" : estado === "PENDENTE" ? "Pendentes" : "Guardados"}
            </button>
          ))}
          <input
            type="number"
            min={inicio}
            max={fim}
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar nº..."
            className="w-36 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-1.5 text-sm outline-none transition focus:border-emerald-400/60"
          />
          {busca && (
            <button
              onClick={() => setBusca("")}
              className="text-xs text-slate-400 hover:text-white"
            >
              Limpar
            </button>
          )}
        </section>

        {/* Grade de números */}
        {carregando ? (
          <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-7 md:grid-cols-10">
            {Array.from({ length: 30 }).map((_, idx) => (
              <div
                key={idx}
                className="h-16 animate-pulse rounded-2xl border border-white/5 bg-white/[0.03]"
              />
            ))}
          </div>
        ) : (
          <section className="grid grid-cols-4 gap-2.5 sm:grid-cols-7 md:grid-cols-10">
            {filtrados.map((item) => {
              const guardado = item.status === "GUARDADO";
              const recemMarcado = ultimoMarcado === item.numero;
              const isParSugerido =
                parSugerido &&
                (item.numero === parSugerido.numero ||
                  item.numero === somaPar - parSugerido.numero);

              return (
                <button
                  key={item.numero}
                  disabled={ocupado === item.numero}
                  onClick={() => alternarNumero(item.numero)}
                  className={`group relative overflow-hidden rounded-2xl border p-2.5 text-center transition-all duration-200 active:scale-90 ${
                    guardado
                      ? "border-emerald-400/60 bg-gradient-to-b from-emerald-500/25 to-teal-600/15 text-emerald-100 shadow-[0_0_22px_rgba(16,185,129,0.2)]"
                      : isParSugerido
                        ? "border-cyan-400/50 bg-cyan-500/10 text-cyan-100 hover:-translate-y-0.5 hover:border-cyan-300"
                        : "border-white/10 bg-white/[0.03] text-slate-200 hover:-translate-y-0.5 hover:border-white/25 hover:bg-white/[0.07]"
                  } ${recemMarcado ? "scale-105 ring-2 ring-emerald-300" : ""}`}
                >
                  <div className="text-sm font-bold tabular-nums">{item.numero}</div>
                  <div className="text-[10px] opacity-75 tabular-nums">
                    {guardado ? `✓ R$ ${item.valor}` : `R$ ${item.valor}`}
                  </div>
                </button>
              );
            })}
          </section>
        )}

        <section className="rounded-2xl border border-white/10 bg-white/[0.03] backdrop-blur">
          <button
            type="button"
            onClick={() => setMostrarHistorico((v) => !v)}
            className="flex w-full items-center justify-between px-4 py-3 text-left"
          >
            <div>
              <div className="text-sm font-semibold text-slate-100">Histórico de depósitos</div>
              <div className="text-xs text-slate-400">
                Últimos 10 depósitos e evolução mensal
              </div>
            </div>
            <span className={`text-slate-400 transition ${mostrarHistorico ? "rotate-180" : ""}`}>⌄</span>
          </button>

          {mostrarHistorico && (
            <div className="grid gap-5 border-t border-white/[0.08] p-4 lg:grid-cols-2">
              <div>
                <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Últimos depósitos
                </h3>
                {historico.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-white/10 px-4 py-6 text-center text-sm text-slate-500">
                    Nenhum depósito marcado ainda.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {historico.map((deposito) => (
                      <div
                        key={`${deposito.numero}-${deposito.markedAt}`}
                        className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2"
                      >
                        <div>
                          <div className="text-sm font-semibold text-slate-100">
                            Número {deposito.numero}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {deposito.markedAt
                              ? new Date(deposito.markedAt).toLocaleString("pt-BR")
                              : "Data indisponível"}
                          </div>
                        </div>
                        <div className="text-sm font-bold text-emerald-300">
                          R$ {deposito.valor.toLocaleString("pt-BR")}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Evolução mensal
                </h3>
                {meses.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-white/10 px-4 py-6 text-center text-sm text-slate-500">
                    Sem dados mensais ainda.
                  </div>
                ) : (
                  <div className="flex h-48 items-end gap-3 rounded-xl border border-white/[0.07] bg-slate-950/40 p-4">
                    {meses.map(([mes, valor]) => (
                      <div key={mes} className="flex h-full flex-1 flex-col justify-end gap-2">
                        <div
                          className="w-full rounded-t-md bg-gradient-to-t from-emerald-500 to-cyan-400 shadow-[0_0_14px_rgba(52,211,153,0.18)]"
                          style={{ height: `${Math.max(8, (valor / maxMes) * 100)}%` }}
                          title={`R$ ${valor.toLocaleString("pt-BR")}`}
                        />
                        <div className="text-center text-[10px] text-slate-500">{mes}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}