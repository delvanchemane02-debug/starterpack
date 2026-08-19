# Starter Packs Nampula

Web app (PWA) de gestão de um negócio de compra e venda de starter packs em Nampula:
controle de stock, atribuições a vendedores, pagamentos M-Pesa e divisão de lucro
entre os 3 sócios, com fecho de ciclo e recálculo automático de quotas.

**Stack:** Next.js (App Router) · Supabase (Postgres + Auth) · Vercel · PWA.

---

## 1. Supabase

1. Cria um projecto em https://supabase.com (região mais próxima, ex.: `eu-west`).
2. No **SQL Editor**, cola e executa, por esta ordem:
   - `supabase/migrations/0001_init.sql`
   - `supabase/seed.sql`
3. Cria o teu utilizador de login (a app não tem registo público):
   **Authentication → Users → Add user** → email + palavra-passe → marca "Auto confirm user".
4. Guarda de **Project Settings → API**:
   - `Project URL`
   - `anon public key`

## 2. Correr localmente

```bash
npm install
cp .env.example .env.local   # e preenche os dois valores do Supabase
npm run dev
```

Abre http://localhost:3000 e entra com o utilizador criado no passo 1.3.

## 3. GitHub + Vercel

1. Cria um repositório no GitHub e faz push deste código.
2. Em https://vercel.com → **Add New Project** → importa o repositório.
3. Em **Environment Variables**, define:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Deploy. A partir daqui, cada push para `main` faz deploy automático.

## 4. Instalar no telemóvel (PWA)

No Android, abre o site no Chrome → menu ⋮ → **Adicionar ao ecrã principal**.
A app abre em ecrã cheio com o ícone próprio, como uma app nativa.

---

## Regras de negócio implementadas

- Preço de venda e custo unitário parametrizados **por ciclo** (fórmulas nunca usam constantes fixas).
- Lucro em **regime de caixa**: `lucro = cobrado × (1 − custo_unit ÷ preco_venda)`.
- Saldo do vendedor: `em falta = atribuído × preco_venda − pago` (view `v_saldo_vendedor`).
- Validações na UI **e** no servidor (triggers): atribuição limitada ao armazém, pagamento limitado à dívida, sem registos em ciclos fechados.
- **Fecho de ciclo** (`fechar_ciclo`, função transaccional): valida que retirar + reinvestir = a haver de cada sócio, regista as retiradas, fecha o ciclo, abre o novo com quotas recalculadas pelo capital reinvestido. **Os saldos dos vendedores zeram** — o assistente avisa o total em dívida que será anulado antes de confirmar.
- Só pode existir **um ciclo activo** (índice único na base de dados).
- Formatação à portuguesa em toda a UI: `7.500 MT`, `4.057,50 MT`.

## Estrutura

```
app/            layout, página principal (auth + tabs), estilos globais
components/     Login, BottomNav, Painel, Vendedores, Registar, Socios, FechoCiclo, Historico
lib/            cliente Supabase, formatação PT, camada de queries
supabase/       migrations (esquema, views, RLS, fechar_ciclo) e seed
public/         manifest, service worker, ícones
```
