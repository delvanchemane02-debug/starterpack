"use client";
import { useEffect, useState } from "react";
import { fmtMT, fmtNum, fmtData } from "@/lib/format";
import { movimentosDoHistorico, apagarRegisto } from "@/lib/queries";

const FILTROS = ["Todos", "Pagamento", "Atribuição", "Stock", "Retirada", "Reinvestimento"];
const TAG = {
  Pagamento: "tag-cyan",
  Atribuição: "tag-ink",
  Stock: "tag-ink",
  Retirada: "tag-mag",
  Reinvestimento: "tag-mag",
};
const APAGAVEIS = ["Pagamento", "Atribuição", "Stock"];

export default function Historico({ dados, avisar, recarregar }) {
  const { ciclos, totaisPorCiclo, totaisActivo, saldos, activo } = dados;
  const [movs, setMovs] = useState(null);
  const [filtro, setFiltro] = useState("Todos");
  const [aConfirmar, setAConfirmar] = useState(null); // movimento à espera de confirmação
  const [aApagar, setAApagar] = useState(false);

  useEffect(() => {
    movimentosDoHistorico().then(setMovs).catch(() => setMovs([]));
  }, [dados]);

  const fechados = ciclos.filter((c) => c.estado === "fechado").reverse();
  const lista = (movs || []).filter((m) => filtro === "Todos" || m.tipo === filtro);

  // impede apagar registos que deixariam os saldos incoerentes
  const impedimento = (m) => {
    if (m.tipo === "Atribuição") {
      const s = saldos.find((x) => x.vendedor_id === m.vendedorId);
      if (s && activo) {
        const novoAEntregar = (s.cartoes_atribuidos - m.cartoes) * activo.preco_venda;
        if (s.pago > novoAEntregar + 0.005)
          return `${s.nome} já pagou ${fmtMT(s.pago)}. Apaga primeiro os pagamentos associados.`;
      }
    }
    if (m.tipo === "Stock" && totaisActivo) {
      if (totaisActivo.armazem - m.cartoes < 0)
        return `Estes cartões já foram atribuídos. Apaga primeiro as atribuições.`;
    }
    return null;
  };

  const descricao = (m) => {
    if (m.tipo === "Pagamento") return `Apagar este pagamento de ${fmtMT(m.valor)}? O em falta de ${m.quem} volta a subir e os totais são recalculados.`;
    if (m.tipo === "Atribuição") return `Apagar esta atribuição de ${fmtNum(m.cartoes)} cartões? Os cartões voltam ao armazém e a dívida de ${m.quem} desce.`;
    return `Apagar esta entrada de ${fmtNum(m.cartoes)} cartões? O armazém e o lote são recalculados.`;
  };

  const confirmar = async (m) => {
    try {
      setAApagar(true);
      await apagarRegisto(m.tipo, m.rawId);
      setAConfirmar(null);
      await recarregar();
      avisar("Registo apagado ✓");
    } catch (e) {
      avisar(e.message || "Não foi possível apagar", "erro");
    } finally {
      setAApagar(false);
    }
  };

  const pedirConfirmacao = (m) => {
    const bloqueio = impedimento(m);
    if (bloqueio) return avisar(bloqueio, "erro");
    setAConfirmar(m);
  };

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
        <div key={m.id}>
          <div className="row-card" style={{ cursor: "default", marginBottom: aConfirmar?.id === m.id ? 6 : 8 }}>
            <span className={`tag ${TAG[m.tipo] || "tag-ink"}`}>{m.tipo}</span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="body-sm" style={{ fontWeight: 600 }}>
                {m.quem || m.detalhe || "—"}
              </div>
              <div className="body-sm mute">
                {fmtData(m.data)} · {m.ciclo}{m.quem && m.detalhe ? ` · ${m.detalhe}` : ""}
              </div>
            </div>
            <div style={{ textAlign: "right" }}>
              {m.valor != null && (
                <div className="body-sm" style={{ fontWeight: 600, whiteSpace: "nowrap" }}>{fmtMT(m.valor)}</div>
              )}
              {m.cicloActivo && APAGAVEIS.includes(m.tipo) && (
                <button className="btn-apagar" onClick={() => pedirConfirmacao(m)}>
                  ✕ Apagar
                </button>
              )}
            </div>
          </div>

          {aConfirmar?.id === m.id && (
            <div className="card card-mag" style={{ marginBottom: 10, padding: "13px 14px" }}>
              <p className="body-sm" style={{ fontWeight: 600, color: "var(--mag-900)", marginBottom: 4 }}>
                {descricao(m).split("?")[0]}?
              </p>
              <p className="body-sm" style={{ color: "var(--mag-800)", marginBottom: 10 }}>
                {descricao(m).split("? ")[1]}
              </p>
              <div style={{ display: "flex", gap: 8 }}>
                <button className="pill pill-mag" style={{ flex: 1, minHeight: 40, padding: "9px" }}
                  disabled={aApagar} onClick={() => confirmar(m)}>
                  {aApagar ? "A apagar…" : "Apagar"}
                </button>
                <button className="pill" style={{ flex: 1, minHeight: 40, padding: "9px", background: "transparent", border: "1px solid rgba(32,30,29,.25)" }}
                  onClick={() => setAConfirmar(null)}>
                  Cancelar
                </button>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
