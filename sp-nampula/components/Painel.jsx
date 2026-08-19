"use client";
import { fmtMT, fmtNum, fmtData, iniciais } from "@/lib/format";

export default function Painel({ dados, irRegistar }) {
  const { activo, totaisActivo: t, saldos } = dados;

  if (!activo || !t)
    return <div className="empty">Não há ciclo activo. Consulta o Histórico.</div>;

  const pct = t.lote > 0 ? Math.min(100, (t.cartoes_cobrados / t.lote) * 100) : 0;
  const dividas = saldos
    .filter((s) => s.em_falta > 0.005)
    .sort((a, b) => b.em_falta - a.em_falta);
  const limiarAlerta = 2000;

  const semanasSemPagar = (s) => {
    if (!s.ultimo_pagamento) return null;
    const dias = Math.floor((Date.now() - new Date(s.ultimo_pagamento)) / 86400000);
    if (dias < 14) return null;
    return `${Math.floor(dias / 7)} semanas sem pagar`;
  };

  return (
    <div>
      <header style={{ marginBottom: 16 }}>
        <h1 style={{ fontSize: 26, fontWeight: 600, letterSpacing: "-0.02em" }}>Starter Packs</h1>
        <p className="body-sm mute">Ciclo {activo.mes}</p>
      </header>

      <div className="card card-cyan hero-dots" style={{ borderRadius: 22, padding: 20 }}>
        <div className="kicker" style={{ color: "var(--cyan-800)" }}>Total cobrado — M-Pesa</div>
        <div className="num-hero" style={{ margin: "8px 0 14px", color: "var(--cyan-900)" }}>
          {fmtMT(t.cobrado)}
        </div>
        <div className="bar"><div style={{ width: `${pct}%` }} /></div>
        <p className="body-sm" style={{ margin: "8px 0 16px", color: "var(--cyan-800)" }}>
          {Math.round(pct)}% do lote · {fmtNum(t.cartoes_cobrados)} de {fmtNum(t.lote)} cartões
        </p>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", position: "relative", zIndex: 1 }}>
          <button className="pill pill-ink" onClick={() => irRegistar(null, "pagamento")}>
            Registar pagamento
          </button>
          <span className="pill pill-outline" style={{ cursor: "default" }}>
            Lucro {fmtMT(t.lucro)}
          </span>
        </div>
      </div>

      <div className="grid3" style={{ marginTop: 10 }}>
        <div className="card card-surface" style={{ padding: "12px 12px" }}>
          <div className="kicker">Capital rec.</div>
          <div className="body" style={{ fontWeight: 600, marginTop: 4 }}>{fmtMT(t.capital_recuperado)}</div>
        </div>
        <div className="card card-surface" style={{ padding: "12px 12px" }}>
          <div className="kicker">Em armazém</div>
          <div className="body" style={{ fontWeight: 600, marginTop: 4 }}>{fmtNum(t.armazem)}</div>
        </div>
        <div className="card card-surface" style={{ padding: "12px 12px" }}>
          <div className="kicker" style={{ color: "var(--mag-700)" }}>Em falta</div>
          <div className="body" style={{ fontWeight: 600, marginTop: 4, color: "var(--mag-700)" }}>
            {fmtMT(t.em_falta)}
          </div>
        </div>
      </div>

      <h2 className="sec-title">Dívidas na rua</h2>
      {dividas.length === 0 && (
        <div className="empty">
          Sem dívidas na rua. Atribui cartões aos vendedores para arrancar o ciclo.
        </div>
      )}
      {dividas.map((s) => (
        <div
          key={s.vendedor_id}
          className={`row-card ${s.em_falta >= limiarAlerta ? "alerta" : ""}`}
          onClick={() => irRegistar(s.vendedor_id, "pagamento")}
          role="button"
        >
          <div className={`avatar ${s.em_falta >= limiarAlerta ? "mag" : ""}`}>{iniciais(s.nome)}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="body" style={{ fontWeight: 600 }}>{s.nome}</div>
            <div className="body-sm mute">
              {s.praca} · {fmtNum(s.cartoes_atribuidos)} cartões
            </div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div className="body" style={{ fontWeight: 600, color: "var(--mag-700)" }}>
              {fmtMT(s.em_falta)}
            </div>
            {semanasSemPagar(s) && (
              <div className="body-sm" style={{ color: "var(--mag-700)", opacity: 0.8 }}>
                {semanasSemPagar(s)}
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
