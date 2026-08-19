"use client";

const ITENS = [
  { id: "painel", lbl: "Painel", ico: "◱" },
  { id: "vendedores", lbl: "Vendedores", ico: "◔" },
  { id: "registar", fab: true },
  { id: "socios", lbl: "Sócios", ico: "◭" },
  { id: "historico", lbl: "Histórico", ico: "◷" },
];

export default function BottomNav({ tab, setTab }) {
  return (
    <nav className="bottomnav" aria-label="Navegação principal">
      {ITENS.map((i) =>
        i.fab ? (
          <button key={i.id} className="fab" aria-label="Registar" onClick={() => setTab("registar")}>
            +
          </button>
        ) : (
          <button
            key={i.id}
            className={`navbtn ${tab === i.id ? "on" : ""}`}
            onClick={() => setTab(i.id)}
          >
            <span className="navico" aria-hidden>{i.ico}</span>
            <span className="navlbl">{i.lbl}</span>
          </button>
        )
      )}
    </nav>
  );
}
