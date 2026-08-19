-- Seed inicial — ciclo Setembro 2026, tudo a zero excepto o lote em armazém
-- NOTA: o utilizador de login cria-se manualmente no painel do Supabase
-- (Authentication → Users → Add user), porque a app não tem registo público.

insert into ciclos (id, mes, estado, preco_venda, custo_unit, aberto_em)
values ('00000000-0000-0000-0000-000000000001', 'Setembro 2026', 'activo', 3, 1.5, current_date);

insert into socios (id, nome) values
  ('00000000-0000-0000-0000-00000000000a', 'Shelton'),
  ('00000000-0000-0000-0000-00000000000b', 'Delvan'),
  ('00000000-0000-0000-0000-00000000000c', 'Flanders');

insert into participacoes (ciclo_id, socio_id, capital, cartoes, quota) values
  ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', 7500, 5000, 0.50),
  ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000b', 6000, 4000, 0.40),
  ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000c', 1500, 1000, 0.10);

-- Lote inicial: 10.000 cartões a 1,50 MT = 15.000 MT
insert into stock_entradas (ciclo_id, cartoes, custo, data)
values ('00000000-0000-0000-0000-000000000001', 10000, 15000, current_date);

-- Equipa real (nenhuma atribuição — todos a zero)
insert into vendedores (nome, praca) values
  ('Arnaldo Ibraimo', 'Nampula 16'),
  ('Raul Figueredo', 'Nampula 21'),
  ('Fernando Vasco', 'Nampula 17'),
  ('Tonecas António', 'Nampula 15'),
  ('Benildo Murrula', 'Nampula 1'),
  ('Amisse Celestino', 'Nampula 3'),
  ('Pedro Patua', 'Nampula 8'),
  ('Isaías António', 'Nampula 18'),
  ('Samito', 'Nampula 19'),
  ('Saraiva Puetua', 'Nampula 20'),
  ('Pascual Alberto', 'Nampula 22'),
  ('Zeferino Amade', 'Rapale 1'),
  ('Lito Nordino', 'Rapale 2'),
  ('Pedro (Mini Bus)', 'Nampula');
