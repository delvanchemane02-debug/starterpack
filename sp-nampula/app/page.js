"use client";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { carregarTudo } from "@/lib/queries";
import Login from "@/components/Login";
import BottomNav from "@/components/BottomNav";
import Painel from "@/components/Painel";
import Vendedores from "@/components/Vendedores";
import Registar from "@/components/Registar";
import Socios from "@/components/Socios";
import Historico from "@/components/Historico";
import FechoCiclo from "@/components/FechoCiclo";

export default function Home() {
  const [sessao, setSessao] = useState(undefined); // undefined = a verificar
  const [dados, setDados] = useState(null);
  const [erro, setErro] = useState("");
  const [tab, setTab] = useState("painel");
  const [toast, setToast] = useState(null); // { msg, tipo }
  const [prefill, setPrefill] = useState(null); // vendedor pré-seleccionado no Registar
  const [fecho, setFecho] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSessao(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSessao(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  const recarregar = useCallback(async () => {
    try {
      setErro("");
      setDados(await carregarTudo());
    } catch (e) {
      setErro(e.message || "Erro a carregar dados");
    }
  }, []);

  useEffect(() => {
    if (sessao) recarregar();
  }, [sessao, recarregar]);

  const avisar = (msg, tipo = "ok") => {
    setToast({ msg, tipo });
    setTimeout(() => setToast(null), 2800);
  };

  const irRegistar = (vendedorId = null, accao = "pagamento") => {
    setPrefill({ vendedorId, accao });
    setTab("registar");
  };

  if (sessao === undefined)
    return <div className="shell empty">A carregar…</div>;

  if (!sessao) return <Login />;

  if (!dados)
    return (
      <div className="shell">
        <div className="empty">{erro ? `⚠ ${erro}` : "A carregar dados…"}</div>
      </div>
    );

  return (
    <div className="shell">
      {fecho ? (
        <FechoCiclo
          dados={dados}
          fechar={() => setFecho(false)}
          avisar={avisar}
          recarregar={recarregar}
        />
      ) : (
        <>
          {tab === "painel" && <Painel dados={dados} irRegistar={irRegistar} />}
          {tab === "vendedores" && <Vendedores dados={dados} irRegistar={irRegistar} />}
          {tab === "registar" && (
            <Registar dados={dados} prefill={prefill} avisar={avisar} recarregar={recarregar} />
          )}
          {tab === "socios" && <Socios dados={dados} abrirFecho={() => setFecho(true)} />}
          {tab === "historico" && <Historico dados={dados} avisar={avisar} recarregar={recarregar} />}
          <BottomNav tab={tab} setTab={(t) => { setPrefill(null); setTab(t); }} />
        </>
      )}
      {toast && <div className={`toast ${toast.tipo === "erro" ? "erro" : ""}`}>{toast.msg}</div>}
    </div>
  );
}
