"use client";

import { useEffect, useState } from "react";

type ItemDesafio = {
  numero: number;
  valor: number;
  status: "PENDENTE" | "GUARDADO";
};

type ResumoDesafio = {
  totalAlvo: number;
  totalGuardado: number;
  restante: number;
  qtdGuardados: number;
  totalItens: number;
  percentual: number;
};

export default function HomePage() {
  const [itens, setItens] = useState<ItemDesafio[]>([]);
  const [resumo, setResumo] = useState<ResumoDesafio | null>(null);
  const [filtro, setFiltro] = useState<"TODOS" | "PENDENTE" | "GUARDADO">("TODOS");
  const [busca, setBusca] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [ocupado, setOcupado] = useState<number | null>(null);

  async function carregar() {
    setCarregando(true);
    try {
      const res = await fetch("/api/desafio", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setResumo(data.resumo);
      setItens(data.itens);
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  async function alternarNumero(numero: number) {
    setOcupado(numero);
    try {
      const res = await fetch(`/api/desafio/${numero}`, { method: "PATCH" });
      if (res.ok) {
        await carregar();
      }
    } finally {
      setOcupado(null);
    }
  }

  const pendentesSet = new Set(
    itens.filter((i) => i.status === "PENDENTE").map((i) => i.numero)
  );
  const parSugerido = itens.find(
    (i) => i.status === "PENDENTE" && i.numero < 67 && pendentesSet.has(134 - i.numero)
  );

  const filtrados = itens.filter((item) => {
    if (filtro !== "TODOS" && item.status !== filtro) return false;
    if (busca.trim() !== "" && !String(item.numero).includes(busca.trim())) return false;
    return true;
  });

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Desafio 1 a 133</h1>
          <p className="text-sm opacity-75">Meta: R$ 8.911,00 · Pares complementares: R$ 134,00</p>
        </div>
        <button
          onClick={carregar}
          className="rounded-lg border px-3 py-2 text-sm font-medium hover:opacity-80"
        >
          Atualizar
        </button>
      </header>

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
            Sugestão de par (R$ 134,00): <strong>{parSugerido.numero}</strong> +{" "}
            <strong>{134 - parSugerido.numero}</strong>
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => alternarNumero(parSugerido.numero)}
              className="rounded-md border px-2.5 py-1 text-xs font-medium"
            >
              Marcar {parSugerido.numero}
            </button>
            <button
              onClick={() => alternarNumero(134 - parSugerido.numero)}
              className="rounded-md border px-2.5 py-1 text-xs font-medium"
            >
              Marcar {134 - parSugerido.numero}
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
          min={1}
          max={133}
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar nº..."
          className="rounded-lg border px-3 py-1.5 text-sm"
        />
      </section>

      {carregando ? (
        <p className="text-sm opacity-75">A carregar os 133 números...</p>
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
                  guardado ? "bg-emerald-600/20 border-emerald-500 font-semibold" : "hover:opacity-80"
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