-- ============================================================
-- Starter Packs Nampula — esquema inicial
-- ============================================================

create table ciclos (
  id uuid primary key default gen_random_uuid(),
  mes text not null,
  estado text not null default 'activo' check (estado in ('activo','fechado')),
  preco_venda numeric not null default 3 check (preco_venda > 0),
  custo_unit numeric not null default 1.5 check (custo_unit >= 0),
  aberto_em date not null default current_date,
  fechado_em date
);

-- só pode haver um ciclo activo de cada vez
create unique index um_ciclo_activo on ciclos (estado) where estado = 'activo';

create table socios (
  id uuid primary key default gen_random_uuid(),
  nome text not null
);

create table participacoes (
  id uuid primary key default gen_random_uuid(),
  ciclo_id uuid references ciclos not null,
  socio_id uuid references socios not null,
  capital numeric not null check (capital >= 0),
  cartoes int,
  quota numeric not null check (quota >= 0 and quota <= 1),
  unique (ciclo_id, socio_id)
);

create table vendedores (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  praca text not null,
  activo boolean not null default true
);

create table stock_entradas (
  id uuid primary key default gen_random_uuid(),
  ciclo_id uuid references ciclos not null,
  cartoes int not null check (cartoes > 0),
  custo numeric not null check (custo >= 0),
  data date not null
);

create table atribuicoes (
  id uuid primary key default gen_random_uuid(),
  ciclo_id uuid references ciclos not null,
  vendedor_id uuid references vendedores not null,
  cartoes int not null check (cartoes > 0),
  data date not null
);

create table pagamentos (
  id uuid primary key default gen_random_uuid(),
  ciclo_id uuid references ciclos not null,
  vendedor_id uuid references vendedores not null,
  valor numeric not null check (valor > 0),
  data date not null,
  metodo text not null default 'M-Pesa'
);

create table retiradas (
  id uuid primary key default gen_random_uuid(),
  ciclo_id uuid references ciclos not null,
  socio_id uuid references socios not null,
  valor numeric not null check (valor > 0),
  tipo text not null check (tipo in ('retirar','reinvestir')),
  data date not null
);

-- ============================================================
-- Views derivadas (nunca guardar valores redundantes)
-- ============================================================

create view v_saldo_vendedor with (security_invoker = true) as
select
  v.id as vendedor_id,
  c.id as ciclo_id,
  v.nome,
  v.praca,
  coalesce(a.cartoes, 0)::int as cartoes_atribuidos,
  round(coalesce(a.cartoes, 0) * c.preco_venda, 2) as a_entregar,
  round(coalesce(p.pago, 0), 2) as pago,
  round(coalesce(a.cartoes, 0) * c.preco_venda - coalesce(p.pago, 0), 2) as em_falta,
  p.ultimo_pagamento
from vendedores v
cross join ciclos c
left join (
  select ciclo_id, vendedor_id, sum(cartoes) as cartoes
  from atribuicoes group by 1, 2
) a on a.ciclo_id = c.id and a.vendedor_id = v.id
left join (
  select ciclo_id, vendedor_id, sum(valor) as pago, max(data) as ultimo_pagamento
  from pagamentos group by 1, 2
) p on p.ciclo_id = c.id and p.vendedor_id = v.id
where v.activo;

create view v_ciclo_totais with (security_invoker = true) as
select
  c.id as ciclo_id,
  c.mes,
  c.estado,
  c.preco_venda,
  c.custo_unit,
  coalesce(s.cartoes, 0)::int as lote,
  coalesce(a.cartoes, 0)::int as atribuidos,
  (coalesce(s.cartoes, 0) - coalesce(a.cartoes, 0))::int as armazem,
  round(coalesce(p.cobrado, 0), 2) as cobrado,
  round(coalesce(p.cobrado, 0) * (c.custo_unit / c.preco_venda), 2) as capital_recuperado,
  round(coalesce(p.cobrado, 0) * (1 - c.custo_unit / c.preco_venda), 2) as lucro,
  round(coalesce(a.cartoes, 0) * c.preco_venda - coalesce(p.cobrado, 0), 2) as em_falta,
  round(coalesce(pc.capital_total, 0), 2) as capital_total,
  floor(coalesce(p.cobrado, 0) / c.preco_venda)::int as cartoes_cobrados
from ciclos c
left join (select ciclo_id, sum(cartoes) as cartoes from stock_entradas group by 1) s on s.ciclo_id = c.id
left join (select ciclo_id, sum(cartoes) as cartoes from atribuicoes group by 1) a on a.ciclo_id = c.id
left join (select ciclo_id, sum(valor) as cobrado from pagamentos group by 1) p on p.ciclo_id = c.id
left join (select ciclo_id, sum(capital) as capital_total from participacoes group by 1) pc on pc.ciclo_id = c.id;

-- ============================================================
-- Validações no servidor (defesa em profundidade; a UI valida primeiro)
-- ============================================================

create or replace function valida_atribuicao() returns trigger
language plpgsql as $$
declare v_armazem int;
begin
  select armazem into v_armazem from v_ciclo_totais where ciclo_id = new.ciclo_id;
  if new.cartoes > coalesce(v_armazem, 0) then
    raise exception 'Só há % cartões em armazém', coalesce(v_armazem, 0);
  end if;
  if (select estado from ciclos where id = new.ciclo_id) <> 'activo' then
    raise exception 'O ciclo está fechado';
  end if;
  return new;
end $$;

create trigger trg_valida_atribuicao
before insert on atribuicoes for each row execute function valida_atribuicao();

create or replace function valida_pagamento() returns trigger
language plpgsql as $$
declare v_em_falta numeric; v_nome text;
begin
  select em_falta, nome into v_em_falta, v_nome
  from v_saldo_vendedor
  where ciclo_id = new.ciclo_id and vendedor_id = new.vendedor_id;
  if new.valor > coalesce(v_em_falta, 0) + 0.005 then
    raise exception '% só deve % MT', coalesce(v_nome, 'O vendedor'), coalesce(v_em_falta, 0);
  end if;
  if (select estado from ciclos where id = new.ciclo_id) <> 'activo' then
    raise exception 'O ciclo está fechado';
  end if;
  return new;
end $$;

create trigger trg_valida_pagamento
before insert on pagamentos for each row execute function valida_pagamento();

-- ============================================================
-- Fecho de ciclo (transaccional, tudo ou nada)
-- p_decisoes: [{"socio_id": "...", "retirar": 1200, "reinvestir": 300}, ...]
-- ============================================================

create or replace function fechar_ciclo(p_ciclo_id uuid, p_novo_mes text, p_decisoes jsonb)
returns uuid
language plpgsql
security invoker
as $$
declare
  v_ciclo ciclos%rowtype;
  v_cap_rec numeric;
  v_lucro numeric;
  v_part record;
  v_dec jsonb;
  v_retirar numeric;
  v_reinvestir numeric;
  v_a_haver numeric;
  v_ja_retirado numeric;
  v_total_novo numeric := 0;
  v_novo_id uuid;
begin
  select * into v_ciclo from ciclos where id = p_ciclo_id for update;
  if not found then raise exception 'Ciclo não encontrado'; end if;
  if v_ciclo.estado <> 'activo' then raise exception 'O ciclo já está fechado'; end if;

  select capital_recuperado, lucro into v_cap_rec, v_lucro
  from v_ciclo_totais where ciclo_id = p_ciclo_id;

  -- validar decisões contra o a_haver de cada sócio
  for v_part in
    select pa.socio_id, pa.quota, s.nome
    from participacoes pa join socios s on s.id = pa.socio_id
    where pa.ciclo_id = p_ciclo_id
  loop
    v_dec := null;
    select d into v_dec from jsonb_array_elements(p_decisoes) d
    where (d->>'socio_id')::uuid = v_part.socio_id;
    if v_dec is null then
      raise exception 'Falta a decisão do sócio %', v_part.nome;
    end if;

    v_retirar := coalesce((v_dec->>'retirar')::numeric, 0);
    v_reinvestir := coalesce((v_dec->>'reinvestir')::numeric, 0);
    if v_retirar < 0 or v_reinvestir < 0 then
      raise exception 'Valores negativos não são permitidos (%).', v_part.nome;
    end if;

    select coalesce(sum(valor), 0) into v_ja_retirado
    from retiradas where ciclo_id = p_ciclo_id and socio_id = v_part.socio_id and tipo = 'retirar';

    v_a_haver := round((v_cap_rec + v_lucro) * v_part.quota - v_ja_retirado, 2);

    if abs((v_retirar + v_reinvestir) - v_a_haver) > 0.01 then
      raise exception 'A soma tem de dar % MT (%).', v_a_haver, v_part.nome;
    end if;

    if v_retirar > 0 then
      insert into retiradas (ciclo_id, socio_id, valor, tipo, data)
      values (p_ciclo_id, v_part.socio_id, v_retirar, 'retirar', current_date);
    end if;
    if v_reinvestir > 0 then
      insert into retiradas (ciclo_id, socio_id, valor, tipo, data)
      values (p_ciclo_id, v_part.socio_id, v_reinvestir, 'reinvestir', current_date);
      v_total_novo := v_total_novo + v_reinvestir;
    end if;
  end loop;

  -- fechar o ciclo actual (os saldos dos vendedores zeram por definição:
  -- o novo ciclo não tem atribuições nem pagamentos)
  update ciclos set estado = 'fechado', fechado_em = current_date where id = p_ciclo_id;

  -- abrir o novo ciclo com os mesmos parâmetros de preço
  insert into ciclos (mes, estado, preco_venda, custo_unit)
  values (p_novo_mes, 'activo', v_ciclo.preco_venda, v_ciclo.custo_unit)
  returning id into v_novo_id;

  -- participações do novo ciclo = valores reinvestidos, quotas recalculadas
  if v_total_novo > 0 then
    insert into participacoes (ciclo_id, socio_id, capital, cartoes, quota)
    select
      v_novo_id,
      (d->>'socio_id')::uuid,
      (d->>'reinvestir')::numeric,
      floor((d->>'reinvestir')::numeric / v_ciclo.custo_unit)::int,
      round((d->>'reinvestir')::numeric / v_total_novo, 4)
    from jsonb_array_elements(p_decisoes) d
    where coalesce((d->>'reinvestir')::numeric, 0) > 0;
  end if;

  return v_novo_id;
end $$;

-- ============================================================
-- RLS: app de utilizador único — qualquer sessão autenticada pode tudo
-- ============================================================

alter table ciclos enable row level security;
alter table socios enable row level security;
alter table participacoes enable row level security;
alter table vendedores enable row level security;
alter table stock_entradas enable row level security;
alter table atribuicoes enable row level security;
alter table pagamentos enable row level security;
alter table retiradas enable row level security;

create policy auth_all_ciclos on ciclos for all to authenticated using (true) with check (true);
create policy auth_all_socios on socios for all to authenticated using (true) with check (true);
create policy auth_all_participacoes on participacoes for all to authenticated using (true) with check (true);
create policy auth_all_vendedores on vendedores for all to authenticated using (true) with check (true);
create policy auth_all_stock on stock_entradas for all to authenticated using (true) with check (true);
create policy auth_all_atribuicoes on atribuicoes for all to authenticated using (true) with check (true);
create policy auth_all_pagamentos on pagamentos for all to authenticated using (true) with check (true);
create policy auth_all_retiradas on retiradas for all to authenticated using (true) with check (true);

revoke all on all tables in schema public from anon;
revoke execute on function fechar_ciclo(uuid, text, jsonb) from anon;
