"use client";
import { useEffect, useState } from "react";
import { fmtMT, fmtNum, fmtData, iniciais } from "@/lib/format";
import { pagamentosDoVendedor } from "@/lib/queries";

export default function Vendedores({ dados, irRegistar }) {
  const { activo, saldos } = dados;
  const [busca, setBusca] = useState("");
  const [praca, setPraca] = useState("Todas");
  const [aberto, setAberto] = useState(null); // saldo do vendedor em detalhe

  const pracas = ["Todas", "Nampula", "Rapale"];

  const lista = saldos
    .filter((s) => praca === "Todas" || s.praca.startsWith(praca))
    .filter((s) => s.nome.toLowerCase().includes(busca.toLowerCase()))
    .sort((a, b) => a.nome.localeCompare(b.nome));

  if (aberto) return <Detalhe s={aberto} activo={activo} voltar={() => setAberto(null)} irRegistar={irRegistar} />;

  return (
    <div>
      <h1 style={{ fontSize: 26, fontWeight: 600, letterSpacing: "-0.02em", marginBottom: 14 }}>
        Vendedores
      </h1>
      <input
        className="input"
        placeholder="Procurar vendedor…"
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
        aria-label="Procurar vendedor"
      />
      <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
        {pracas.map((p) => (
          <button key={p} className={`chip ${praca === p ? "on" : ""}`} onClick={() => setPraca(p)}>
            {p}
          </button>
        ))}
      </div>

      {lista.length === 0 && <div className="empty">Nenhum vendedor encontrado.</div>}
      {lista.map((s) => (
        <div key={s.vendedor_id} className="row-card" onClick={() => setAberto(s)} role="button">
          <div className="avatar">{iniciais(s.nome)}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="body" style={{ fontWeight: 600 }}>{s.nome}</div>
            <div className="body-sm mute">
              {s.praca} · {fmtNum(s.cartoes_atribuidos)} cartões · pago {fmtMT(s.pago)}
            </div>
          </div>
          {s.em_falta > 0.005 ? (
            <div className="body" style={{ fontWeight: 600, color: "var(--mag-700)" }}>{fmtMT(s.em_falta)}</div>
          ) : (
            <span className="tag tag-cyan">em dia</span>
          )}
        </div>
      ))}
    </div>
  );
}

function Detalhe({ s, activo, voltar, irRegistar }) {
  const [pags, setPags] = useState(null);

  useEffect(() => {
    if (activo) pagamentosDoVendedor(activo.id, s.vendedor_id).then(setPags).catch(() => setPags([]));
  }, [activo, s.vendedor_id]);

  return (
    <div>
      <button className="back-btn" onClick={voltar} aria-label="Voltar">←</button>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
        <div className="avatar" style={{ width: 52, height: 52, fontSize: 17 }}>{iniciais(s.nome)}</div>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 600, letterSpacing: "-0.02em" }}>{s.nome}</h1>
          <p className="body-sm mute">{s.praca}</p>
        </div>
      </div>

      <div className="card card-mag hero-dots mag" style={{ borderRadius: 22, padding: 20, marginBottom: 10 }}>
        <div className="kicker" style={{ color: "var(--mag-800)" }}>Em falta</div>
        <div className="num-hero" style={{ margin: "8px 0 14px", color: "var(--mag-900)" }}>
          {fmtMT(s.em_falta)}
        </div>
        <button
          className="pill pill-ink"
          style={{ position: "relative", zIndex: 1 }}
          onClick={() => irRegistar(s.vendedor_id, "pagamento")}
        >
          Registar pagamento
        </button>
      </div>

      <div className="grid3">
        <div className="card card-surface" style={{ padding: 12 }}>
          <div className="kicker">Atribuído</div>
          <div className="body" style={{ fontWeight: 600, marginTop: 4 }}>{fmtNum(s.cartoes_atribuidos)}</div>
        </div>
        <div className="card card-surface" style={{ padding: 12 }}>
          <div className="kicker">A entregar</div>
          <div className="body" style={{ fontWeight: 600, marginTop: 4 }}>{fmtMT(s.a_entregar)}</div>
        </div>
        <div className="card card-surface" style={{ padding: 12 }}>
          <div className="kicker">Pago</div>
          <div className="body" style={{ fontWeight: 600, marginTop: 4 }}>{fmtMT(s.pago)}</div>
        </div>
      </div>

      <h2 className="sec-title">Pagamentos M-Pesa</h2>
      {pags === null && <div className="empty">A carregar…</div>}
      {pags && pags.length === 0 && <div className="empty">Ainda sem pagamentos este ciclo.</div>}
      {pags &&
        pags.map((p) => (
          <div key={p.id} className="row-card" style={{ cursor: "default" }}>
            <span className="tag tag-cyan">M-Pesa</span>
            <div style={{ flex: 1 }} className="body-sm mute">{fmtData(p.data)}</div>
            <div className="body" style={{ fontWeight: 600 }}>{fmtMT(p.valor)}</div>
          </div>
        ))}
    </div>
  );
}
