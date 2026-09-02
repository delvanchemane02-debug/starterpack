"use client";
import { supabase } from "./supabase";

// Carrega todo o estado necessário para a app num só passo.
export async function carregarTudo() {
  const { data: ciclos, error: e1 } = await supabase
    .from("ciclos")
    .select("*")
    .order("aberto_em", { ascending: true });
  if (e1) throw e1;

  const activo = ciclos.find((c) => c.estado === "activo") || null;

  const [vend, tot, saldos, parts, socios, retir] = await Promise.all([
    supabase.from("vendedores").select("*").eq("activo", true).order("nome"),
    supabase.from("v_ciclo_totais").select("*"),
    activo
      ? supabase.from("v_saldo_vendedor").select("*").eq("ciclo_id", activo.id)
      : Promise.resolve({ data: [] }),
    activo
      ? supabase.from("participacoes").select("*, socios(nome)").eq("ciclo_id", activo.id)
      : Promise.resolve({ data: [] }),
    supabase.from("socios").select("*").order("nome"),
    activo
      ? supabase.from("retiradas").select("*").eq("ciclo_id", activo.id)
      : Promise.resolve({ data: [] }),
  ]);
  for (const r of [vend, tot, parts, socios, retir]) if (r.error) throw r.error;

  const totais = Object.fromEntries((tot.data || []).map((t) => [t.ciclo_id, t]));

  return {
    ciclos,
    activo,
    totaisActivo: activo ? totais[activo.id] || null : null,
    totaisPorCiclo: totais,
    vendedores: vend.data || [],
    saldos: saldos.data || [],
    participacoes: (parts.data || []).sort((a, b) => b.quota - a.quota),
    socios: socios.data || [],
    retiradas: retir.data || [],
  };
}

export async function pagamentosDoVendedor(cicloId, vendedorId) {
  const { data, error } = await supabase
    .from("pagamentos")
    .select("*")
    .eq("ciclo_id", cicloId)
    .eq("vendedor_id", vendedorId)
    .order("data", { ascending: false });
  if (error) throw error;
  return data;
}

export async function registarPagamento(cicloId, vendedorId, valor, data) {
  const { error } = await supabase
    .from("pagamentos")
    .insert({ ciclo_id: cicloId, vendedor_id: vendedorId, valor, data, metodo: "M-Pesa" });
  if (error) throw error;
}

export async function registarAtribuicao(cicloId, vendedorId, cartoes, data) {
  const { error } = await supabase
    .from("atribuicoes")
    .insert({ ciclo_id: cicloId, vendedor_id: vendedorId, cartoes, data });
  if (error) throw error;
}

export async function registarStock(cicloId, cartoes, custo, data) {
  const { error } = await supabase
    .from("stock_entradas")
    .insert({ ciclo_id: cicloId, cartoes, custo, data });
  if (error) throw error;
}

export async function fecharCiclo(cicloId, novoMes, decisoes) {
  // decisoes: [{ socio_id, retirar, reinvestir }]
  const { data, error } = await supabase.rpc("fechar_ciclo", {
    p_ciclo_id: cicloId,
    p_novo_mes: novoMes,
    p_decisoes: decisoes,
  });
  if (error) throw error;
  return data;
}

export async function movimentosDoHistorico() {
  const [at, pg, st, rt] = await Promise.all([
    supabase.from("atribuicoes").select("*, vendedores(nome), ciclos(mes, estado)").order("data", { ascending: false }).limit(200),
    supabase.from("pagamentos").select("*, vendedores(nome), ciclos(mes, estado)").order("data", { ascending: false }).limit(200),
    supabase.from("stock_entradas").select("*, ciclos(mes, estado)").order("data", { ascending: false }).limit(100),
    supabase.from("retiradas").select("*, socios(nome), ciclos(mes, estado)").order("data", { ascending: false }).limit(100),
  ]);
  for (const r of [at, pg, st, rt]) if (r.error) throw r.error;

  const movs = [
    ...(at.data || []).map((m) => ({ tipo: "Atribuição", data: m.data, quem: m.vendedores?.nome, vendedorId: m.vendedor_id, cartoes: m.cartoes, detalhe: `${m.cartoes} cartões`, ciclo: m.ciclos?.mes, cicloActivo: m.ciclos?.estado === "activo", rawId: m.id, id: "a" + m.id })),
    ...(pg.data || []).map((m) => ({ tipo: "Pagamento", data: m.data, quem: m.vendedores?.nome, vendedorId: m.vendedor_id, valor: m.valor, ciclo: m.ciclos?.mes, cicloActivo: m.ciclos?.estado === "activo", rawId: m.id, id: "p" + m.id })),
    ...(st.data || []).map((m) => ({ tipo: "Stock", data: m.data, cartoes: m.cartoes, detalhe: `${m.cartoes} cartões`, valor: m.custo, ciclo: m.ciclos?.mes, cicloActivo: m.ciclos?.estado === "activo", rawId: m.id, id: "s" + m.id })),
    ...(rt.data || []).map((m) => ({ tipo: m.tipo === "retirar" ? "Retirada" : "Reinvestimento", data: m.data, quem: m.socios?.nome, valor: m.valor, ciclo: m.ciclos?.mes, cicloActivo: false, id: "r" + m.id })),
  ];
  movs.sort((x, y) => (x.data < y.data ? 1 : -1));
  return movs;
}

const TABELA_POR_TIPO = { Pagamento: "pagamentos", Atribuição: "atribuicoes", Stock: "stock_entradas" };

export async function apagarRegisto(tipo, rawId) {
  const tabela = TABELA_POR_TIPO[tipo];
  if (!tabela) throw new Error("Este tipo de registo não pode ser apagado");
  const { error } = await supabase.from(tabela).delete().eq("id", rawId);
  if (error) throw error;
}
