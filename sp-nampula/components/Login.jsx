"use client";
import { useState } from "react";
import { supabase } from "@/lib/supabase";

export default function Login() {
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [erro, setErro] = useState("");
  const [aCarregar, setACarregar] = useState(false);

  const entrar = async (e) => {
    e.preventDefault();
    setErro("");
    setACarregar(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password: pass });
    setACarregar(false);
    if (error) setErro("Email ou palavra-passe incorrectos.");
  };

  return (
    <div className="shell" style={{ paddingTop: 70 }}>
      <div className="kicker" style={{ color: "var(--cyan-700)" }}>NAMPULA</div>
      <h1 style={{ fontSize: 34, fontWeight: 600, letterSpacing: "-0.02em", margin: "6px 0 4px" }}>
        Starter Packs
      </h1>
      <p className="body-sm mute" style={{ marginBottom: 30 }}>
        Gestão de stock, vendas e sociedade
      </p>
      <form onSubmit={entrar}>
        <label className="lbl" htmlFor="email">Email</label>
        <input id="email" className="input" type="email" value={email}
          onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        <label className="lbl" htmlFor="pass">Palavra-passe</label>
        <input id="pass" className="input" type="password" value={pass}
          onChange={(e) => setPass(e.target.value)} autoComplete="current-password" required />
        {erro && <p className="hint mag" style={{ marginTop: 0 }}>{erro}</p>}
        <button className="pill pill-cyan" type="submit" disabled={aCarregar}>
          {aCarregar ? "A entrar…" : "Entrar"}
        </button>
      </form>
    </div>
  );
}
