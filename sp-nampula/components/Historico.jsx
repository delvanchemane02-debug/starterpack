"use client";
import { useEffect, useState } from "react";
import { fmtMT, fmtNum, fmtData } from "@/lib/format";
import { movimentosDoHistorico } from "@/lib/queries";

const FILTROS = ["Todos", "Pagamento", "Atribuição", "Stock", "Retirada", "Reinvestimento"];
const TAG = {
  Pagamento: "tag-cyan",
  Atribuição: "tag-ink",
  Stock: "tag-ink",
  Retirada: "tag-mag",
  Reinvestimento: "tag-mag",
};

export default function Historico({ dados }) {
  const { ciclos, totaisPorCiclo } = dados;
  const [movs, setMovs] = useState(null);
  const [filtro, setFiltro] = useState("Todos");

  useEffect(() => {
    movimentosDoHistorico().then(setMovs).catch(() => setMovs([]));
  }, [dados]);

  const fechados = ciclos.filter((c) => c.estado === "fechado").reverse();
  const lista = (movs || []).filter((m) => filtro === "Todos" || m.tipo === filtro);

  return (
    <div>
      <h1 style={{ fontSize: 26, fontWeight: 600, letterSpacing: "-0.02em", marginBottom: 14 }}>
        Histórico
      </h1>

      <h2 className="sec-title" style={{ marginTop: 0 }}>Ciclos fechados</h2>
      {fechados.length === 0 && <div className="empty">Ainda nenhum ciclo fechado.</div>}
      {fechados.map((c) => {
        const t = totaisPorCiclo[c.id];
        return (
          <div key={c.id} className="card" style={{ marginBottom: 10 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
              <span className="body" style={{ fontWeight: 600 }}>{c.mes}</span>
              <span className="tag tag-ink">fechado</span>
            </div>
            {t && (
              <p className="body-sm mute" style={{ marginTop: 6, lineHeight: 1.6 }}>
                Cobrado {fmtMT(t.cobrado)} · Lucro {fmtMT(t.lucro)} · Lote {fmtNum(t.lote)} cartões
              </p>
            )}
          </div>
        );
      })}

      <h2 className="sec-title">Movimentos</h2>
      <div style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
        {FILTROS.map((f) => (
          <button key={f} className={`chip ${filtro === f ? "on" : ""}`} onClick={() => setFiltro(f)}>
            {f}
          </button>
        ))}
      </div>

      {movs === null && <div className="empty">A carregar…</div>}
      {movs && lista.length === 0 && <div className="empty">Sem movimentos deste tipo.</div>}
      {lista.map((m) => (
        <div key={m.id} className="row-card" style={{ cursor: "default" }}>
          <span className={`tag ${TAG[m.tipo] || "tag-ink"}`}>{m.tipo}</span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="body-sm" style={{ fontWeight: 600 }}>
              {m.quem || m.detalhe || "—"}
            </div>
            <div className="body-sm mute">
              {fmtData(m.data)} · {m.ciclo}{m.quem && m.detalhe ? ` · ${m.detalhe}` : ""}
            </div>
          </div>
          {m.valor != null && (
            <div className="body-sm" style={{ fontWeight: 600, whiteSpace: "nowrap" }}>{fmtMT(m.valor)}</div>
          )}
        </div>
      ))}
    </div>
  );
}
