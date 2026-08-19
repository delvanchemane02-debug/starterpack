"use client";
import { fmtMT, fmtNum, fmtPct, iniciais } from "@/lib/format";
import { supabase } from "@/lib/supabase";

const CORES_QUOTA = ["var(--mag-800)", "var(--mag-500)", "var(--mag-300)"];

export default function Socios({ dados, abrirFecho }) {
  const { activo, totaisActivo: t, participacoes, retiradas } = dados;

  if (!activo || !t)
    return <div className="empty">Não há ciclo activo. Consulta o Histórico.</div>;

  const lucroUnit = activo.preco_venda - activo.custo_unit;
  const retiradasDe = (socioId, tipo) =>
    retiradas.filter((r) => r.socio_id === socioId && r.tipo === tipo).reduce((s, r) => s + Number(r.valor), 0);

  return (
    <div>
      <div className="kicker" style={{ color: "var(--mag-700)", marginBottom: 6 }}>
        Sociedade — ciclo activo
      </div>
      <h1 style={{ fontSize: 26, fontWeight: 600, letterSpacing: "-0.02em", marginBottom: 14 }}>
        Sócios
      </h1>

      <div className="card card-mag hero-dots mag" style={{ borderRadius: 22, padding: 20 }}>
        <div className="kicker" style={{ color: "var(--mag-800)" }}>Lucro acumulado</div>
        <div className="num-hero" style={{ margin: "8px 0 10px", color: "var(--mag-900)" }}>
          {fmtMT(t.lucro)}
        </div>
        <p className="body-sm" style={{ color: "var(--mag-800)", lineHeight: 1.55 }}>
          De cada {String(activo.preco_venda).replace(".", ",")} MT cobrados,{" "}
          {String(lucroUnit).replace(".", ",")} MT é lucro · capital recuperado{" "}
          {fmtMT(t.capital_recuperado)} de {fmtMT(t.capital_total)}
        </p>
      </div>

      <h2 className="sec-title">Quotas</h2>
      <div className="quota-bar" aria-hidden>
        {participacoes.map((p, i) => (
          <div key={p.id} style={{ width: `${p.quota * 100}%`, background: CORES_QUOTA[i % 3] }} />
        ))}
      </div>

      <div style={{ marginTop: 14 }}>
        {participacoes.map((p, i) => {
          const parteLucro = t.lucro * p.quota;
          const jaRetirado = retiradasDe(p.socio_id, "retirar");
          const aHaver = (Number(t.capital_recuperado) + Number(t.lucro)) * p.quota - jaRetirado;
          return (
            <div key={p.id} className="row-card" style={{ cursor: "default", alignItems: "flex-start" }}>
              <div className="avatar mag" style={{ marginTop: 2 }}>{iniciais(p.socios?.nome || "?")}</div>
              <div style={{ flex: 1 }}>
                <div className="body" style={{ fontWeight: 600, display: "flex", alignItems: "center", gap: 8 }}>
                  {p.socios?.nome}
                  <span
                    style={{ width: 10, height: 10, borderRadius: "50%", background: CORES_QUOTA[i % 3], display: "inline-block" }}
                    aria-hidden
                  />
                </div>
                <div className="body-sm mute">
                  {fmtMT(p.capital)} · {fmtNum(p.cartoes || 0)} cartões · quota {fmtPct(p.quota)}
                </div>
                <div className="body-sm" style={{ marginTop: 4 }}>
                  {jaRetirado > 0 && <>Retirado: {fmtMT(jaRetirado)} · </>}
                  A haver: <b>{fmtMT(Math.max(0, aHaver))}</b>
                </div>
              </div>
              <div className="body" style={{ fontWeight: 600, color: "var(--mag-700)", whiteSpace: "nowrap" }}>
                {fmtMT(parteLucro)}
              </div>
            </div>
          );
        })}
      </div>

      <button className="pill pill-mag" style={{ width: "100%", marginTop: 16 }} onClick={abrirFecho}>
        Fechar ciclo {activo.mes}
      </button>

      <button
        className="pill"
        style={{ width: "100%", marginTop: 10, background: "transparent", border: "1px solid rgba(32,30,29,.25)" }}
        onClick={() => supabase.auth.signOut()}
      >
        Terminar sessão
      </button>
    </div>
  );
}
