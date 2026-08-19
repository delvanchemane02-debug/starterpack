// Formatação à portuguesa: 7.500 · 4.057,50 MT
const nf0 = new Intl.NumberFormat("pt-PT", { maximumFractionDigits: 0 });
const nf2 = new Intl.NumberFormat("pt-PT", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const fmtNum = (n) => nf0.format(Math.round(Number(n) || 0));

export const fmtMT = (n) => {
  const v = Number(n) || 0;
  const inteiro = Math.abs(v - Math.round(v)) < 0.005;
  return (inteiro ? nf0.format(Math.round(v)) : nf2.format(v)) + " MT";
};

export const fmtPct = (n) => nf0.format(Math.round((Number(n) || 0) * 100)) + "%";

export const hoje = () => new Date().toISOString().slice(0, 10);

export const fmtData = (iso) => {
  if (!iso) return "";
  const [a, m, d] = iso.split("-");
  const meses = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
  return `${parseInt(d, 10)} ${meses[parseInt(m, 10) - 1]} ${a}`;
};

export const iniciais = (nome) =>
  nome
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();

export const proximoMes = (mesActual) => {
  // 'Setembro 2026' -> 'Outubro 2026'
  const meses = ["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];
  const partes = (mesActual || "").trim().split(/\s+/);
  const i = meses.findIndex((m) => m.toLowerCase() === (partes[0] || "").toLowerCase());
  let ano = parseInt(partes[1], 10) || new Date().getFullYear();
  if (i === -1) return "Novo ciclo";
  const j = (i + 1) % 12;
  if (j === 0) ano += 1;
  return `${meses[j]} ${ano}`;
};
