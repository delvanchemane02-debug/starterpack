"use client";
import { useEffect, useState } from "react";
import { fmtMT, fmtNum, hoje } from "@/lib/format";
import { registarPagamento, registarAtribuicao, registarStock } from "@/lib/queries";

const ACOES = [
  { id: "pagamento", lbl: "Pagamento", ico: "₪" },
  { id: "atribuicao", lbl: "Atribuição", ico: "⇢" },
  { id: "stock", lbl: "Stock", ico: "▤" },
];

export default function Registar({ dados, prefill, avisar, recarregar }) {
  const { activo, totaisActivo: t, saldos } = dados;
  const [acao, setAcao] = useState(prefill?.accao || "pagamento");
  const [vendedorId, setVendedorId] = useState(prefill?.vendedorId || "");
  const [valor, setValor] = useState("");
  const [cartoes, setCartoes] = useState("");
  const [data, setData] = useState(hoje());
  const [aGravar, setAGravar] = useState(false);

  useEffect(() => {
    if (prefill) {
      setAcao(prefill.accao || "pagamento");
      setVendedorId(prefill.vendedorId || "");
    }
  }, [prefill]);

  if (!activo || !t)
    return <div className="empty">Não há ciclo activo. Abre um novo ciclo a partir do fecho.</div>;

  const saldoSel = saldos.find((s) => s.vendedor_id === vendedorId);
  const listaVend = [...saldos].sort((a, b) => a.nome.localeCompare(b.nome));

  const submeter = async () => {
    const v = parseFloat(String(valor).replace(",", "."));
    const c = parseInt(cartoes, 10);
    try {
      if (acao === "pagamento") {
        if (!vendedorId) return avisar("Escolhe o vendedor", "erro");
        if (!v || v <= 0) return avisar("Indica um valor válido em MT", "erro");
        if (saldoSel && v > saldoSel.em_falta + 0.005)
          return avisar(`${saldoSel.nome} só deve ${fmtMT(saldoSel.em_falta)}`, "erro");
        setAGravar(true);
        await registarPagamento(activo.id, vendedorId, v, data);
        avisar(`Pagamento de ${fmtMT(v)} registado ✓`);
      } else if (acao === "atribuicao") {
        if (!vendedorId) return avisar("Escolhe o vendedor", "erro");
        if (!c || c <= 0) return avisar("Indica um número de cartões válido", "erro");
        if (c > t.armazem) return avisar(`Só há ${fmtNum(t.armazem)} cartões em armazém`, "erro");
        setAGravar(true);
        await registarAtribuicao(activo.id, vendedorId, c, data);
        avisar(`${fmtNum(c)} cartões atribuídos ✓`);
      } else {
        if (!c || c <= 0) return avisar("Indica um número de cartões válido", "erro");
        setAGravar(true);
        await registarStock(activo.id, c, c * activo.custo_unit, data);
        avisar(`Entrada de ${fmtNum(c)} cartões registada ✓`);
      }
      setValor("");
      setCartoes("");
      await recarregar();
    } catch (e) {
      avisar(e.message || "Não foi possível gravar", "erro");
    } finally {
      setAGravar(false);
    }
  };

  return (
    <div>
      <h1 style={{ fontSize: 26, fontWeight: 600, letterSpacing: "-0.02em", marginBottom: 18 }}>
        Registar
      </h1>

      <div style={{ display: "flex", gap: 18, justifyContent: "center", marginBottom: 8 }}>
        {ACOES.map((a) => (
          <div key={a.id} style={{ textAlign: "center" }}>
            <button
              className={`acao-circ ${acao === a.id ? "on" : ""}`}
              onClick={() => setAcao(a.id)}
              aria-label={a.lbl}
            >
              {a.ico}
            </button>
            <div className="body-sm" style={{ marginTop: 6, fontWeight: acao === a.id ? 600 : 400 }}>
              {a.lbl}
            </div>
          </div>
        ))}
      </div>

      <div className="card" style={{ marginTop: 14 }}>
        {acao !== "stock" && (
          <>
            <label className="lbl" htmlFor="vend">Vendedor</label>
            <select id="vend" className="input" value={vendedorId} onChange={(e) => setVendedorId(e.target.value)}>
              <option value="">Escolher…</option>
              {listaVend.map((s) => (
                <option key={s.vendedor_id} value={s.vendedor_id}>
                  {s.nome} — {s.praca}
                </option>
              ))}
            </select>
          </>
        )}

        {acao === "pagamento" && (
          <>
            <label className="lbl" htmlFor="valor">Valor recebido (MT)</label>
            <input id="valor" className="input" type="number" inputMode="decimal" min="0" step="0.5"
              value={valor} onChange={(e) => setValor(e.target.value)} placeholder="0" />
            {saldoSel && <p className="hint mag">Em falta: {fmtMT(saldoSel.em_falta)}</p>}
          </>
        )}

        {acao === "atribuicao" && (
          <>
            <label className="lbl" htmlFor="cart">Número de cartões</label>
            <input id="cart" className="input" type="number" inputMode="numeric" min="0"
              value={cartoes} onChange={(e) => setCartoes(e.target.value)} placeholder="0" />
            {cartoes > 0 && (
              <p className="hint">
                = {fmtMT(cartoes * activo.preco_venda)} a entregar ({fmtMT(activo.preco_venda).replace(" MT", "")} MT/cartão)
              </p>
            )}
          </>
        )}

        {acao === "stock" && (
          <>
            <label className="lbl" htmlFor="cart2">Número de cartões</label>
            <input id="cart2" className="input" type="number" inputMode="numeric" min="0"
              value={cartoes} onChange={(e) => setCartoes(e.target.value)} placeholder="0" />
            {cartoes > 0 && (
              <p className="hint">Custo: {fmtMT(cartoes * activo.custo_unit)} ({String(activo.custo_unit).replace(".", ",")} MT/cartão)</p>
            )}
          </>
        )}

        <label className="lbl" htmlFor="data">Data</label>
        <input id="data" className="input" type="date" value={data} onChange={(e) => setData(e.target.value)} />

        <button className="pill pill-cyan" onClick={submeter} disabled={aGravar}>
          {aGravar ? "A gravar…" : "Registar"}
        </button>
      </div>

      <p className="body-sm mute" style={{ textAlign: "center", marginTop: 16 }}>
        Em armazém: {fmtNum(t.armazem)} cartões · Lote: {fmtNum(t.lote)}
      </p>
    </div>
  );
}
