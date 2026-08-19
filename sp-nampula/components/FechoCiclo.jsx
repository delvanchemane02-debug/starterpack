"use client";
import { useMemo, useState } from "react";
import { fmtMT, fmtPct, proximoMes } from "@/lib/format";
import { fecharCiclo } from "@/lib/queries";

export default function FechoCiclo({ dados, fechar, avisar, recarregar }) {
  const { activo, totaisActivo: t, participacoes, retiradas } = dados;
  const [passo, setPasso] = useState(1);
  const [aFechar, setAFechar] = useState(false);
  const novoMes = proximoMes(activo.mes);

  // a_haver por sócio
  const linhas = useMemo(
    () =>
      participacoes.map((p) => {
        const jaRetirado = retiradas
          .filter((r) => r.socio_id === p.socio_id && r.tipo === "retirar")
          .reduce((s, r) => s + Number(r.valor), 0);
        const aHaver = Math.max(
          0,
          Math.round(((Number(t.capital_recuperado) + Number(t.lucro)) * p.quota - jaRetirado) * 100) / 100
        );
        return { socio_id: p.socio_id, nome: p.socios?.nome, quota: p.quota, aHaver };
      }),
    [participacoes, retiradas, t]
  );

  // decisões: por omissão, reinvestir tudo
  const [decisoes, setDecisoes] = useState(() =>
    Object.fromEntries(linhas.map((l) => [l.socio_id, { reinvestir: l.aHaver }]))
  );

  const reinvestirDe = (id) => Number(decisoes[id]?.reinvestir) || 0;
  const retirarDe = (l) => Math.round((l.aHaver - reinvestirDe(l.socio_id)) * 100) / 100;

  const capitalNovo = linhas.reduce((s, l) => s + reinvestirDe(l.socio_id), 0);

  const invalido = linhas.some((l) => {
    const r = reinvestirDe(l.socio_id);
    return r < 0 || r > l.aHaver + 0.005;
  });

  const confirmar = async () => {
    try {
      setAFechar(true);
      await fecharCiclo(
        activo.id,
        novoMes,
        linhas.map((l) => ({
          socio_id: l.socio_id,
          retirar: retirarDe(l),
          reinvestir: reinvestirDe(l.socio_id),
        }))
      );
      await recarregar();
      avisar(`Ciclo fechado. ${novoMes} está aberto ✓`);
      fechar();
    } catch (e) {
      avisar(e.message || "Não foi possível fechar o ciclo", "erro");
    } finally {
      setAFechar(false);
    }
  };

  return (
    <div>
      <button className="back-btn" onClick={fechar} aria-label="Voltar">←</button>
      <div className="kicker" style={{ color: "var(--mag-700)" }}>Fecho de ciclo</div>
      <h1 style={{ fontSize: 24, fontWeight: 600, letterSpacing: "-0.02em", margin: "4px 0 10px" }}>
        {activo.mes}
      </h1>
      <div style={{ display: "flex", gap: 6, marginBottom: 18 }}>
        {[1, 2, 3, 4, 5].map((n) => (
          <span key={n} className={`step-dot ${passo >= n ? "on" : ""}`} />
        ))}
      </div>

      {passo === 1 && (
        <>
          <div className="card">
            <h2 className="body" style={{ fontWeight: 600, marginBottom: 10 }}>① Resumo do ciclo</h2>
            <Linha k="Cobrado (M-Pesa)" v={fmtMT(t.cobrado)} />
            <Linha k="Capital recuperado" v={fmtMT(t.capital_recuperado)} />
            <Linha k="Lucro acumulado" v={fmtMT(t.lucro)} />
            <Linha k="Cartões ainda em armazém" v={t.armazem} />
          </div>
          {Number(t.em_falta) > 0.005 && (
            <div className="card card-mag" style={{ marginTop: 10 }}>
              <p className="body" style={{ color: "var(--mag-900)", fontWeight: 600 }}>
                Atenção: {fmtMT(t.em_falta)} em dívidas de vendedores serão anulados no fecho.
              </p>
              <p className="body-sm" style={{ color: "var(--mag-800)", marginTop: 6 }}>
                Os saldos de todos os vendedores começam a zero no novo ciclo. Se preferires, cobra primeiro e fecha depois.
              </p>
            </div>
          )}
          <button className="pill pill-cyan" style={{ marginTop: 14 }} onClick={() => setPasso(2)}>
            Continuar
          </button>
        </>
      )}

      {passo === 2 && (
        <>
          <div className="card">
            <h2 className="body" style={{ fontWeight: 600, marginBottom: 10 }}>② Divisão do lucro</h2>
            {linhas.map((l) => (
              <Linha key={l.socio_id} k={`${l.nome} (${fmtPct(l.quota)})`} v={`a haver ${fmtMT(l.aHaver)}`} />
            ))}
            <p className="body-sm mute" style={{ marginTop: 8 }}>
              A haver = capital recuperado × quota + lucro × quota − retiradas já feitas.
            </p>
          </div>
          <button className="pill pill-cyan" style={{ marginTop: 14 }} onClick={() => setPasso(3)}>
            Continuar
          </button>
        </>
      )}

      {passo === 3 && (
        <>
          <div className="card">
            <h2 className="body" style={{ fontWeight: 600, marginBottom: 4 }}>③ Retirar ou reinvestir</h2>
            <p className="body-sm mute" style={{ marginBottom: 14 }}>
              Para cada sócio, indica quanto reinveste no novo ciclo. O resto é retirado.
            </p>
            {linhas.map((l) => (
              <div key={l.socio_id} style={{ marginBottom: 14 }}>
                <label className="lbl">
                  {l.nome} — a haver {fmtMT(l.aHaver)}
                </label>
                <input
                  className="input"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  max={l.aHaver}
                  step="0.5"
                  value={decisoes[l.socio_id]?.reinvestir ?? ""}
                  onChange={(e) =>
                    setDecisoes((d) => ({ ...d, [l.socio_id]: { reinvestir: e.target.value } }))
                  }
                  style={{ marginBottom: 4 }}
                />
                <p className="body-sm" style={{ color: retirarDe(l) < 0 ? "var(--mag-700)" : "inherit", opacity: 0.75 }}>
                  Reinveste {fmtMT(reinvestirDe(l.socio_id))} · Retira {fmtMT(retirarDe(l))}
                </p>
              </div>
            ))}
            {invalido && (
              <p className="hint mag">A soma de cada sócio tem de dar o seu valor a haver.</p>
            )}
          </div>
          <button className="pill pill-cyan" style={{ marginTop: 14 }} disabled={invalido} onClick={() => setPasso(4)}>
            Continuar
          </button>
        </>
      )}

      {passo === 4 && (
        <>
          <div className="card">
            <h2 className="body" style={{ fontWeight: 600, marginBottom: 10 }}>
              ④ Novas quotas — {novoMes}
            </h2>
            {capitalNovo <= 0 && (
              <p className="body-sm mute">
                Ninguém reinveste: o novo ciclo abre sem capital nem participações.
              </p>
            )}
            {capitalNovo > 0 &&
              linhas
                .filter((l) => reinvestirDe(l.socio_id) > 0)
                .map((l) => (
                  <Linha
                    key={l.socio_id}
                    k={l.nome}
                    v={`${fmtMT(reinvestirDe(l.socio_id))} → ${fmtPct(reinvestirDe(l.socio_id) / capitalNovo)}`}
                  />
                ))}
            {capitalNovo > 0 && <Linha k="Capital do novo ciclo" v={fmtMT(capitalNovo)} forte />}
          </div>
          <button className="pill pill-cyan" style={{ marginTop: 14 }} onClick={() => setPasso(5)}>
            Continuar
          </button>
        </>
      )}

      {passo === 5 && (
        <>
          <div className="card card-mag">
            <h2 className="body" style={{ fontWeight: 600, color: "var(--mag-900)", marginBottom: 8 }}>
              ⑤ Confirmar fecho
            </h2>
            <p className="body-sm" style={{ color: "var(--mag-800)", lineHeight: 1.6 }}>
              O ciclo {activo.mes} fecha definitivamente. As retiradas ficam registadas,
              {Number(t.em_falta) > 0.005 && <> {fmtMT(t.em_falta)} em dívidas serão anulados,</>}{" "}
              e o ciclo {novoMes} abre com todos os vendedores e o armazém a zero.
            </p>
          </div>
          <button className="pill pill-mag" style={{ width: "100%", marginTop: 14 }} onClick={confirmar} disabled={aFechar}>
            {aFechar ? "A fechar…" : `Fechar e abrir ${novoMes}`}
          </button>
        </>
      )}

      {passo > 1 && passo < 5 && (
        <button
          className="pill"
          style={{ width: "100%", marginTop: 10, background: "transparent", border: "1px solid rgba(32,30,29,.25)" }}
          onClick={() => setPasso(passo - 1)}
        >
          Voltar
        </button>
      )}
    </div>
  );
}

function Linha({ k, v, forte }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", gap: 12 }}>
      <span className="body-sm mute">{k}</span>
      <span className="body-sm" style={{ fontWeight: forte ? 600 : 500, textAlign: "right" }}>{v}</span>
    </div>
  );
}
