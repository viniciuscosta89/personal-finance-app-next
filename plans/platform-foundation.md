# Fundação da plataforma (Next 16 + Vite+ + fate client-only + domínio)

## Goal
Preparar a base do Personal Finance App: migrar para Next 16 e pacotes atuais, trocar Biome/Prettier por Vite+ (`vp`), criar a camada de dados client-only com fate persistida em IndexedDB (semeada a partir do `data.json`), implementar e testar as funções de domínio, e provar o pipeline de ponta a ponta ligando os cards do Overview a dados reais, com um smoke test em Playwright.

## Contexto verificado no código (leia antes de começar)
- `package.json`: Next 15.3.3, `dev` = `next dev --turbopack`, `lint` = `next lint`, Biome 1.9.4 + Prettier + `prettier-plugin-tailwindcss`, `@types/node` ^20, zod ^3.
- **zod e `@hookform/resolvers` não são usados em nenhum arquivo de `src/`** (só `src/components/ui/form.tsx` usa react-hook-form, sem zod). A migração para zod 4 não quebra código existente.
- `src/components/ui/sidebar.tsx` (linhas 92 e 117) tem comentários `// biome-ignore ...` que precisam ser removidos/convertidos.
- `src/consts/navigation.ts` lista 5 rotas (`/`, `/transactions`, `/budgets`, `/pots`, `/recurring-bills`), mas só existem `src/app/page.tsx` e `src/app/transactions/page.tsx`. As outras 3 páginas precisam de placeholders para o smoke test.
- `src/app/transactions/page.tsx` renderiza um `<main>` aninhado dentro do `<main>` do layout. Corrigir para `<div>` (o HTML fica válido e o E2E não fica ambíguo).
- `src/app/page.tsx` usa `SimpleCard` com valores fixos **em centavos** (`483600`), formatados com `currency(value, { fromCents: true })`.
- `src/app/components/PotsCard/index.tsx` importa de `@phosphor-icons/react/dist/ssr` e também de `@phosphor-icons/react/ssr`. Padronizar para `/ssr`.
- No `data.json`, a transação mais recente é de `2024-08-19` (há duas nesse dia: 14:23Z e 20:23Z). Todas as datas estão em UTC (`Z`).
- Nenhum pacote novo (`react-fate`, `@nkzw/*`, `vite-plus`) está instalado ainda.

## Files to change
- `package.json`: versões, scripts (`dev`, `build`, `start`, `check`, `fmt`, `lint`, `test`, `test:e2e`) e remoção de Biome/Prettier.
- `pnpm-workspace.yaml`: remover `@biomejs/biome` de `onlyBuiltDependencies` e adicionar o que o Vite+/Playwright pedirem.
- `.nvmrc`: `24`.
- `next.config.ts`: revisar depois do codemod (`optimizePackageImports`, chaves movidas de `experimental`).
- `tsconfig.json`: ajustes do codemod (ex.: `jsx: "react-jsx"`) e `exclude` de `e2e`/`playwright.config.ts` se for necessário.
- `biome.json`, `.prettierrc`: **remover**.
- `vite.config.ts` (**novo**): config do Vite+ (lint, fmt, test). Não pode afetar o Next.
- `vitest.setup.ts` (**novo**): `@testing-library/jest-dom`, `fake-indexeddb/auto`.
- `playwright.config.ts`, `e2e/smoke.spec.ts` (**novos**).
- `.gitignore`: `test-results/`, `playwright-report/`, `blob-report/`.
- `src/components/ui/sidebar.tsx`: trocar os comentários `biome-ignore`.
- `src/lib/data/schema.ts` (**novo**): schemas zod 4 do `data.json` e tipos inferidos.
- `src/lib/data/normalize.ts` (**novo**): ids determinísticos, normalização de avatar, conversão para centavos.
- `src/lib/data/seed-data.ts` (**novo**): importa `data.json` (copiado para `src/lib/data/data.json`), valida e normaliza.
- `src/lib/fate/schema.ts`, `src/lib/fate/client.ts`, `src/lib/fate/mutations.ts`, `src/lib/fate/views.ts`, `src/lib/fate/seed.ts` (**novos**).
- `src/components/providers/FateProvider.tsx`, `src/components/ClientOnly.tsx`, `src/components/ErrorBoundary.tsx` (**novos**, client).
- `src/lib/finance/money.ts`, `dates.ts`, `budgets.ts`, `transactions.ts`, `recurring-bills.ts`, `overview.ts`, `pots.ts` (**novos**) e os `*.test.ts` correspondentes.
- `src/app/layout.tsx`: montar o `FateProvider`.
- `src/app/page.tsx`: virar shell RSC com Suspense. Novo `src/app/components/BalanceSummary/index.tsx` (client) que lê da fate.
- `src/app/budgets/page.tsx`, `src/app/pots/page.tsx`, `src/app/recurring-bills/page.tsx` (**novos**, placeholders RSC).
- `src/app/transactions/page.tsx`: `<main>` vira `<div>`, com `h1`.

## Steps

### Fase 0: Branch e commit do estado atual
1. Rode `git status` para confirmar que só existe o commit inicial e que o trabalho atual não está commitado.
2. `git checkout -b feat/platform-foundation`.
3. `git add -A && git commit` **sem alterar nada**, com a mensagem:
   ```
   chore: snapshot current work before platform foundation

   Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
   ```
   Daqui em diante, faça **um commit ao fim de cada fase** (ou de cada passo grande), sempre terminando a mensagem com a linha `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
   - Verificação: `git log --oneline` mostra 2 commits e `git status` está limpo.

### Fase 1: Node 24, Next 16 e atualização de pacotes
4. Rode `node -v`. Se for < 24, instale com `nvm install 24 && nvm use 24` (ou o gerenciador que estiver disponível). Escreva `24` em `.nvmrc`. Adicione `"engines": { "node": ">=24" }` ao `package.json`. Se não for possível instalar o Node 24, **pare e reporte** (a fate exige Node 24).
5. Rode `npx @next/codemod@latest upgrade latest` e aceite os codemods sugeridos (async request APIs, remoção de `next lint` etc.). Confira o diff.
6. Ajustes manuais:
   - `scripts.dev` → `next dev` (o Turbopack já é o padrão no 16; o `build` também usa Turbopack por padrão).
   - Remova `scripts.lint` (`next lint` não existe mais). Os novos scripts entram na Fase 2.
   - `next.config.ts`: confirme se `experimental.optimizePackageImports` ainda existe no 16 (leia `node_modules/next/dist/server/config-shared.d.ts`). Se `@phosphor-icons/react` já estiver na lista padrão do Next, remova a opção. Se não estiver, mantenha.
   - `layout.tsx` já usa `await cookies()`. Faça `grep -rn "cookies()\|headers()\|searchParams\|params" src` para confirmar que não sobrou nenhum uso síncrono.
7. Atualize o restante para a versão mais recente: `pnpm up --latest` (inclui react/react-dom ≥ 19.2, `@types/react*`, `@types/node@24`, zod 4, `@hookform/resolvers`, motion, lucide-react, phosphor, radix, tailwind, `tw-animate-css`, typescript). Confirme com `pnpm ls react next zod @types/node`.
8. zod 4: como não há uso em `src/`, basta checar se `@hookform/resolvers` ≥ 5.1 (que suporta zod 4) foi instalado. Daqui em diante, use `import { z } from 'zod'` (API v4: `z.iso.datetime()`, `z.email()` etc.).
9. Rode `pnpm dev` e abra `/` e `/transactions` no navegador. Depois rode `pnpm build`.
   - Verificação: `pnpm build` passa e o dev server sobe sem erros. Faça o commit.

### Fase 2: Tooling com Vite+ (`vp`)
10. Remova o Biome e o Prettier: `pnpm remove @biomejs/biome prettier prettier-plugin-tailwindcss`. Apague `biome.json` e `.prettierrc`. Tire `@biomejs/biome` do `pnpm-workspace.yaml`.
11. Instale `pnpm add -D vite-plus` e as dependências de teste: `@testing-library/react @testing-library/dom @testing-library/jest-dom @testing-library/user-event jsdom fake-indexeddb`. **Antes de configurar, leia a documentação do Vite+ e os tipos em `node_modules/vite-plus` (`vp --help`, `vp check --help`)** para confirmar como a config é exportada (`defineConfig` de `vite-plus`) e quais blocos ela aceita (`lint`, `fmt`, `test`). Se o Vite+ trouxer o Vitest embutido, não instale `vitest` separado.
12. Crie o `vite.config.ts` na raiz. Ele só é usado pelo `vp`; o Next ignora esse arquivo. Conteúdo pretendido (adapte à API real):
    - `resolve.alias`: `{ '@': path.resolve(import.meta.dirname, 'src') }`.
    - `test`: `environment: 'jsdom'`, `setupFiles: ['./vitest.setup.ts']`, `include: ['src/**/*.test.{ts,tsx}']`, `exclude: ['e2e/**', 'node_modules/**', '.next/**']`, `globals: false`.
    - JSX: se os testes `.tsx` não compilarem, configure o runtime automático (`oxc.jsx.runtime = 'automatic'` ou `@vitejs/plugin-react`, só dentro desta config).
    - `lint` (Oxlint): plugins `react`, `typescript`, `jsx-a11y`, `nextjs`, se existirem. Ignore `.next/**`, `node_modules/**`, `playwright-report/**`, `src/components/ui/**` (código gerado pelo shadcn; opcional, decida após rodar).
    - `fmt` (Oxfmt): mantenha o estilo atual do Biome, ou seja, aspas simples, `jsxQuoteStyle` duplo, `trailingCommas: all`, `semi: true`, `printWidth: 80`, indentação de 2 espaços, `arrowParens: always`.
    - **Ordenação de classes Tailwind**: verifique na documentação do Oxfmt se existe uma opção equivalente ao `prettier-plugin-tailwindcss` (ex.: `sortTailwindcss`/`experimentalSortTailwind`). Se existir, ative apontando para `src/app/globals.css`. Se não existir, **não volte para o Prettier**. Registre a lacuna no README/comentário do `vite.config.ts` e siga em frente.
13. Crie o `vitest.setup.ts` com `import '@testing-library/jest-dom/vitest'` e `import 'fake-indexeddb/auto'`.
14. Scripts no `package.json`:
    ```json
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "check": "vp check",
    "fmt": "vp fmt",
    "lint": "vp lint",
    "test": "vp test",
    "test:e2e": "playwright test"
    ```
    Se `vp check` não fizer type check com o plugin do Next (tipos de rotas em `.next/types`), adicione `"typecheck": "next typegen && tsc --noEmit"` e encadeie em `check` (`vp check && pnpm typecheck`). Confirme o comportamento antes de decidir.
15. Em `src/components/ui/sidebar.tsx`, troque os dois `// biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>` por `// oxlint-disable-next-line react-hooks/exhaustive-deps -- <motivo real>`, ou apague-os se o Oxlint não reclamar.
16. Rode `pnpm fmt` uma vez para reformatar o projeto. Faça isso num commit separado ("style: format with oxfmt"), para não poluir os diffs seguintes.
17. Crie `src/lib/finance/sanity.test.ts` com `expect(1 + 1).toBe(2)` só para validar a infraestrutura. Apague esse arquivo na Fase 4.
    - Verificação: `pnpm check`, `pnpm test` e `pnpm build` passam (este último confirma que o `vite.config.ts` não interfere no Next). Faça o commit.

### Fase 3: Camada de dados (zod 4 + fate client-only)
18. **Dinheiro (decisão): inteiros em centavos em todo o estado e no domínio.** O seed converte com `Math.round(value * 100)`. A formatação usa `currency(cents, { fromCents: true }).format()`, que é o padrão que o `SimpleCard` já segue. Justificativa: depósitos e saques mudam o saldo várias vezes e são persistidos, e somas de float acumulam erro (`0.1 + 0.2`). Com inteiros, as somas são exatas, os testes ficam simples e as mutations não dependem do currency.js. Crie `src/lib/finance/money.ts` com `toCents(dollars)`, `formatCents(cents, { signed?: boolean })` e `parseMoneyInput(str): number` (para formulários futuros, via `currency(str).intValue`).
19. Copie `../personal-finance-app/starter-code/data.json` para `src/lib/data/data.json` (o RSC não lê esse arquivo; ele só entra no bundle do cliente para o seed).
20. `src/lib/data/schema.ts` (zod 4) define os schemas **brutos** (`RawTransaction`, `RawBudget`, `RawPot`, `RawBalance`, `RawData`) e os tipos **normalizados** do app:
    - `Transaction { id, name, avatar, category: Category, date: string (ISO), amount: number /*cents, negativo = despesa*/, recurring: boolean }`
    - `Budget { id, category: Category, maximum: number /*cents*/, theme: string }`
    - `Pot { id, name, target: number, total: number /*cents*/, theme: string }`
    - `Balance { id: 'balance', current, income, expenses /*cents*/ }`
    - `CATEGORIES` como tupla `as const` com as 10 categorias do brief e `Category = (typeof CATEGORIES)[number]`. Use `z.enum(CATEGORIES)`. Para o tema, use `z.string().regex(/^#[0-9a-f]{6}$/i)`.
21. `src/lib/data/normalize.ts`:
    - `slugify(s)` → minúsculas, sem acentos, com espaços e símbolos virando `-` (`'Dining Out'` → `'dining-out'`).
    - `budgetId(category)` = `budget-${slugify(category)}`. `potId(name)` = `pot-${slugify(name)}`. Um budget por categoria é regra do brief, então colisões viram erro de validação na criação.
    - `transactionId(t)` = `tx-` + hash FNV-1a 32-bit em hex de `` `${name}|${date}|${amount}` ``. Na normalização da lista, se houver colisão, acrescente o sufixo `-2`, `-3` e assim por diante, na ordem do arquivo (determinístico).
    - `normalizeAvatar('./assets/images/avatars/x.jpg')` → `'/images/avatars/x.jpg'` (troca o prefixo `./assets/images/` por `/images/`; aceita caminhos que já estejam normalizados).
    - `normalizeData(raw): { balance, transactions, budgets, pots }`, que valida com zod, converte para centavos e gera os ids.
22. `src/lib/data/seed-data.ts`: `export const seedData = normalizeData(rawJson)` (memoizado no módulo).
23. **Antes de escrever código fate**: instale `pnpm add react-fate @nkzw/fate @nkzw/fate-indexeddb` e **leia** os `.d.ts` em `node_modules/react-fate`, `node_modules/@nkzw/fate` e `node_modules/@nkzw/fate-indexeddb`, além da documentação em https://fate.technology (seções client-only/local state, mutations, persistence). Confirme as assinaturas reais de `clientSchema`, `createClient`, `registerClientSchema`, `mutation`, `store.create/update/delete`, `dataView`, `clientQuery`, `useRequest`, `useView`, `useMutation`/execução de mutation, `createPersistence`, `createIndexedDBStorage`, e se existe `defaults`/estado inicial. **Os passos 24 a 29 descrevem a intenção. Adapte os nomes à API real** e registre as divergências num comentário no topo de `src/lib/fate/client.ts`.
24. `src/lib/fate/schema.ts`: `clientSchema({ roots, types })` com os tipos `Transaction`, `Budget`, `Pot`, `Balance` (campos da Fase 3, passo 20) e as roots:
    - `transactions` (lista), `budgets` (lista), `pots` (lista), `balance` (singleton `Balance` com id `'balance'`), e uma root/registro `Meta { id: 'meta', seededAt: string | null, version: number }` para controlar o seed.
25. `src/lib/fate/views.ts`: `dataView<T>('Type')({...})` com views pequenas e reutilizáveis: `BalanceView` (current, income, expenses), `TransactionView` (todos os campos), `BudgetView`, `PotView`. Exporte também as queries (`clientQuery.byId('Balance', 'balance')`, listas) para uso com `useRequest`.
26. `src/lib/fate/mutations.ts`: todas recebem e escrevem **centavos**, validam a entrada com zod e lançam `Error` com mensagem clara quando são inválidas.
    - `budget.create({ category, maximum, theme })`: `id = budgetId(category)` e erro se a categoria já tiver budget.
    - `budget.update({ id, category?, maximum?, theme? })`: se a categoria mudar, o id **não** muda (ids só precisam ser estáveis na criação).
    - `budget.delete({ id })`.
    - `pot.create({ name, target, theme })` com `total = 0`. Id `potId(name)`, com sufixo se já existir.
    - `pot.update({ id, name?, target?, theme? })`.
    - `pot.delete({ id })`: `balance.current += pot.total`, depois remove o pot.
    - `pot.deposit({ id, amount })`: `amount > 0`, `amount <= balance.current`. Faz `pot.total += amount` e `balance.current -= amount`.
    - `pot.withdraw({ id, amount })`: `amount > 0`, `amount <= pot.total`. Faz `pot.total -= amount` e `balance.current += amount`.
    - `app.seed(data)`: `store.create` para cada registro e grava `Meta.seededAt`/`version`.
    - Ponha as regras de saldo em funções puras em `src/lib/finance/pots.ts` (`applyDeposit(pot, balance, amount)`, `applyWithdraw`, `applyDelete`), que retornam os novos valores ou lançam erro. As mutations só chamam essas funções e gravam o resultado no store. Assim a regra fica testável sem a fate.
27. `src/lib/fate/client.ts`: `export function createFateClient()`, que chama `createClient({ persistence: createPersistence({ key: 'personal-finance-app', storage: createIndexedDBStorage() }) })` e depois `.registerClientSchema(schema, mutations)`. **Não** crie o client no escopo do módulo (o módulo é avaliado no SSR, onde não há IndexedDB). Exporte também `createTestFateClient()`, sem persistência (ou com o `fake-indexeddb`), para os testes.
28. `src/lib/fate/seed.ts`: `ensureSeeded(client)`, que espera a hidratação da persistência (veja na API se existe `ready`/`hydrate`/promise), lê `Meta`, e se `seededAt` for nulo ou `version` for menor que `SEED_VERSION`, executa `app.seed(seedData)`. Precisa ser idempotente: chamar duas vezes não duplica nada. Se a fate tiver `defaults`/estado inicial nativo e isso for mais simples, use-o e documente.
29. Componentes client:
    - `src/components/ClientOnly.tsx`: renderiza o `fallback` no servidor e na primeira renderização, e os `children` só depois de montar (`useSyncExternalStore` com snapshot de servidor `false`).
    - `src/components/ErrorBoundary.tsx`: error boundary de classe simples, com `fallback` e botão de "Try again" (ou use `react-error-boundary` se preferir adicionar a dependência).
    - `src/components/providers/FateProvider.tsx` (`'use client'`): cria o client com `useState(() => createFateClient())` dentro de `ClientOnly`, chama `ensureSeeded` (via `use()` de uma promise memoizada ou num efeito com estado `ready`) e renderiza `<FateClient client={fate}>{children}</FateClient>`. **Atenção**: não bloqueie o layout inteiro (sidebar e títulos são RSC). O provider só envolve os `children`, e cada bloco de dados é que suspende. Se o `FateClient` precisar existir no SSR, renderize os children normalmente e deixe só os blocos de dados dentro de `ClientOnly`/Suspense. Escolha a opção que a API permitir e documente.
30. `src/app/layout.tsx`: envolva o conteúdo de `<main>` (por dentro do `Transition`) com `<FateProvider>`. O layout continua sendo RSC.
31. Testes da Fase 3 (veja a seção Tests): normalização, ids, schemas, regras de pots e uma integração da fate com o client de teste (seed, depois deposit e withdraw, depois conferência do saldo).
    - Verificação: `pnpm check`, `pnpm test` e `pnpm build`. Faça o commit.

### Fase 4: Funções de domínio puras (`src/lib/finance`)
Todas são puras, recebem arrays normalizados (em centavos) e não importam nada da fate nem do React.
32. `dates.ts`:
    - `latestTransactionDate(txs): Date`, que usa o máximo das datas (deve resultar em 2024-08-19).
    - `currentMonth(txs): { year, month }`, derivado de `latestTransactionDate` (agosto de 2024). **Use getters UTC** (`getUTCFullYear`/`getUTCMonth`/`getUTCDate`) em tudo para não depender do fuso.
    - `isSameMonth(dateIso, {year, month})`.
    - `formatTxDate(iso)` → `'19 Aug 2024'` (`Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' })`).
33. `budgets.ts`:
    - `spentByCategory(txs, category, month)` = soma de `-amount` das transações com `amount < 0` dessa categoria no mês (retorna positivo).
    - `latestByCategory(txs, category, n = 3)`: ordena por data desc, sem filtro de mês.
    - `budgetSummaries(budgets, txs)` → `{ ...budget, spent, remaining: max(0, maximum - spent), latest }[]`.
    - `budgetTotals(budgets, txs)` → `{ spent, limit }` (para a donut no futuro).
34. `transactions.ts`:
    - `SORT_OPTIONS = ['latest','oldest','a-z','z-a','highest','lowest'] as const` e `parseSort(param)`, com fallback para `latest`.
    - `parseCategory(param)` → `Category | 'all'`. Aceita o slug ou o nome da categoria. O fallback é `'all'`.
    - `searchTransactions(txs, query)`: busca no nome, sem diferenciar maiúsculas/minúsculas e com trim. Opcionalmente também casa o valor formatado.
    - `filterByCategory`, `sortTransactions(txs, sort)`. Para `highest`/`lowest`, compare `amount` com sinal (highest = maior valor, então receitas vêm primeiro). Desempate pela data desc e depois pelo id, para ficar estável.
    - `paginate(items, page, perPage = 10)` → `{ items, page, totalPages, totalItems }`, com `page` limitado a `[1, totalPages]` e `totalPages >= 1`.
    - `queryTransactions(txs, { search, sort, category, page })`, que compõe tudo acima. Os parâmetros vêm das `searchParams` do RSC.
35. `recurring-bills.ts`:
    - `recurringBills(txs)`: só `recurring === true`, **uma por vendor (name)**, mantendo a ocorrência mais recente. O `dueDay` é o dia do mês (UTC) da data dessa ocorrência.
    - `billStatus(bill, txs, refDate)` → `'paid' | 'due-soon' | 'upcoming'`. Fica `paid` se existir transação recorrente do vendor no mês corrente com dia ≤ dia de referência. Fica `due-soon` se não estiver paga e `dueDay` estiver em `(refDay, refDay + 5]` (ou seja, até o dia 24 de agosto com ref 19). Fora isso, `upcoming`.
    - `recurringBillsSummary(txs)` → `{ paid: {count,total}, upcoming: {count,total}, dueSoon: {count,total}, totalBills }`. Totais em centavos positivos. Seguindo o design, `upcoming` inclui os due-soon; documente a escolha.
    - `sortBills` com as mesmas 6 opções. Para bills, `latest` = dia do mês mais cedo, conforme o brief. Mais `searchBills`.
36. `overview.ts`:
    - `overviewSummary({ balance, pots, budgets, transactions })` → `{ balance: {current, income, expenses}, pots: { totalSaved, top4 }, latestTransactions: 5 mais recentes, budgets: budgetSummaries, recurring: recurringBillsSummary }`.
    - **Income/Expenses** vêm do registro `Balance` (valores do `data.json`), não são recalculados. `current` é alterado pelas mutations de pots.
37. Apague o `sanity.test.ts`.
    - Verificação: `pnpm test` (todos verdes) e `pnpm check`. Faça o commit.

### Fase 5: Overview ligado à fate + smoke test E2E
38. `src/app/components/BalanceSummary/index.tsx` (`'use client'`): `useRequest` da query de `Balance` e `useView(BalanceView, ...)`. Renderiza os 3 `SimpleCard` (Current Balance escuro, Income, Expenses) com valores em centavos. Adicione `data-testid="balance-current"` no `<p>` de valor do `SimpleCard`, ou use `aria-label`, preferindo seletores por role/text.
39. `src/app/components/BalanceSummary/BalanceSummarySkeleton.tsx`: 3 cards com `Skeleton` do shadcn.
40. `src/app/page.tsx` (RSC): mantém o `h1`, exporta `metadata` e renderiza
    ```tsx
    <ErrorBoundary fallback={...}><ClientOnly fallback={<BalanceSummarySkeleton/>}><Suspense fallback={<BalanceSummarySkeleton/>}><BalanceSummary/></Suspense></ClientOnly></ErrorBoundary>
    ```
    O `PotsCard` continua estático (fora do escopo).
41. Placeholders RSC em `src/app/budgets/page.tsx`, `src/app/pots/page.tsx` e `src/app/recurring-bills/page.tsx`, cada um com `metadata` (`'<Nome> | Personal Finance App'`) e `<h1>`. Em `src/app/transactions/page.tsx`, troque `<main>` por `<div>` com `<h1>Transactions</h1>`.
42. Playwright: `pnpm add -D @playwright/test` e depois `pnpm exec playwright install chromium` (`--with-deps` se o WSL pedir). Crie `playwright.config.ts`:
    - `testDir: 'e2e'`, `use.baseURL: 'http://localhost:3000'`, projeto `chromium` (Desktop Chrome).
    - `webServer: { command: 'pnpm build && pnpm start', url: 'http://localhost:3000', reuseExistingServer: !process.env.CI, timeout: 180_000 }`.
43. `e2e/smoke.spec.ts`:
    - **navegação pelo sidebar**: viewport desktop (1440x900). Para cada item de `NAVIGATION_ITEMS`, clique no link do sidebar e confira a URL e o `heading` de nível 1 com o label.
    - **teclado**: a partir de `/`, use `Tab` até o link "Transactions" do sidebar (`expect(link).toBeFocused()`), `Enter`, e confira a URL. Repita para as demais rotas ou faça pelo menos 2.
    - **dados**: em `/`, espere o card "Current Balance" mostrar `$4,836.00` (o valor do `data.json`, vindo da fate e do IndexedDB). Recarregue a página e confira de novo (persistência).
    - Use um `browser.newContext()` limpo por teste para que o IndexedDB comece vazio.
    - Verificação: `pnpm test:e2e`, `pnpm test`, `pnpm check` e `pnpm build`. Faça o commit final.

## Tests
Coloque os testes unitários ao lado do código (`*.test.ts(x)`). Rode com `pnpm test`.
- `src/lib/data/normalize.test.ts`: `slugify`; `normalizeAvatar` (com prefixo `./assets` e já normalizado); `transactionId` estável entre execuções e com sufixo em colisão; `normalizeData(data.json)` retorna 49 transações, 4 budgets e 5 pots com ids únicos e valores em centavos (`balance.current === 483600`); `schema` rejeita uma categoria inválida.
- `src/lib/finance/money.test.ts`: `toCents(0.1 + 0.2) === 30`, `formatCents`, `parseMoneyInput`.
- `src/lib/finance/pots.test.ts`: deposit/withdraw/delete atualizam saldo e pot; erros quando o valor é ≤ 0, quando o deposit é maior que o saldo e quando o withdraw é maior que o total.
- `src/lib/finance/dates.test.ts`: o mês corrente é agosto de 2024 e a referência é 2024-08-19 (UTC).
- `src/lib/finance/budgets.test.ts`: `spent` de agosto por categoria com valores calculados à mão a partir do `data.json`; `latestByCategory` retorna 3 em ordem desc; uma categoria sem transações dá 0 e `[]`.
- `src/lib/finance/transactions.test.ts`: as 6 ordenações, busca case-insensitive, filtro por categoria, paginação (49 itens → 5 páginas, a última com 9; página fora do intervalo é ajustada), `parseSort`/`parseCategory` com fallback.
- `src/lib/finance/recurring-bills.test.ts`: um item por vendor; classificação paid/due-soon/upcoming com refDate 2024-08-19; totais. Também casos sintéticos na borda do intervalo (dia 24 é due soon, dia 25 não).
- `src/lib/finance/overview.test.ts`: agregado completo a partir do seed.
- `src/lib/fate/fate.test.ts`: client de teste → `ensureSeeded` duas vezes (sem duplicar) → `pot.deposit` reduz `balance.current` → `pot.delete` devolve o total.
- `src/app/components/BalanceSummary/BalanceSummary.test.tsx`: renderiza com `FateClient` de teste já semeado e mostra `$4,836.00`, `$3,814.25` e `$1,700.50`.
- E2E: `e2e/smoke.spec.ts` (veja o passo 43). Rode com `pnpm test:e2e`.

Comandos: `pnpm check`, `pnpm test`, `pnpm build`, `pnpm test:e2e`.

## Riscos e incertezas
- **API de seed da fate**: o seed client-only não está documentado. Mitigação: ler os `.d.ts` e a documentação (passo 23), centralizar a lógica em `ensureSeeded`, usar o marcador `Meta.version` para idempotência e migrações futuras, e cobrir com teste de integração. Se `store.create` não existir dentro de mutations, procure `defaults`/`initialState` ou escrita direta no cache. Documente o que for usado.
- **Hidratação da persistência**: se a fate não expuser um "ready", o seed pode rodar antes da leitura do IndexedDB e duplicar dados. Confirme na API e, se for preciso, aguarde a hidratação antes de ler `Meta`.
- **SSR e IndexedDB**: módulos client também rodam no SSR. Nunca crie o client nem acesse `indexedDB` no escopo do módulo; use `ClientOnly`. Se o `FateClient`/`useRequest` quebrar no servidor, mantenha todos os blocos de dados dentro de `ClientOnly`.
- **Vite+ e Next convivendo**: o Vite+ é novo. Confirme que o `vite.config.ts` não entra no build do Next (o `tsconfig` inclui `**/*.ts`, então ele é type-checked: garanta que os tipos de `vite-plus` resolvam). Confirme também que o `vp check` não tenta "buildar" o app e que o Oxlint ignora `.next/`. Se o `vp check` não fizer type check com o plugin do Next, use o script `typecheck` (passo 14).
- **Ordenação de classes Tailwind no Oxfmt**: pode não existir. Nesse caso é uma lacuna conhecida e aceita (decisão do usuário: não manter o Prettier).
- **zod 4**: não há uso atual em `src/`, então não há quebra. Só confirme a compatibilidade de `@hookform/resolvers` com zod 4 para os formulários futuros.
- **Node 24 local**: confira com `node -v`. O WSL pode estar numa versão antiga. Sem Node 24, a fate não roda.
- **Next 16**: os codemods podem mexer em `next.config.ts`/`tsconfig.json`. Revise o diff. `optimizePackageImports` pode ter mudado ou virado padrão para o phosphor.
- **Playwright no WSL**: pode faltar bibliotecas do sistema. Use `pnpm exec playwright install --with-deps chromium` (exige sudo).
- **Fuso horário**: datas como `2024-08-19T20:23:11Z` mudam de dia em UTC-3 só perto da meia-noite UTC, mas use UTC em todo o domínio para eliminar o risco.

## Assumptions and out of scope
**Suposições**
- Valores em centavos inteiros no store e no domínio. O currency.js fica só para formatação e parsing de input.
- Income e Expenses do Overview vêm de `balance.income`/`balance.expenses` do `data.json` e não são recalculados.
- O "mês corrente" e a "data de referência" vêm da transação mais recente (19/08/2024), não do relógio do sistema.
- Ao editar a categoria de um budget, o id é mantido. Ids determinísticos só valem para a criação e o seed.
- `data.json` é copiado para `src/lib/data/` e só é usado no cliente para o seed. O RSC nunca lê esse arquivo.
- `src/components/ui/**` (shadcn) pode ser excluído do lint se gerar ruído.

**Fora do escopo (próximos planos)**
- Página Transactions completa (busca, ordenação, filtro e paginação na UI, ligados às `searchParams`).
- Página Budgets (donut chart, cards, modais de criar/editar/excluir com react-hook-form + zod 4).
- Página Pots (cards com barra de progresso, modais de criar/editar/excluir/adicionar/retirar).
- Página Recurring Bills (resumo, busca, ordenação, lista).
- O restante do Overview (Pots, Budgets, Transactions e Recurring Bills reais em vez do `PotsCard` estático).
- Fidelidade visual ao Figma, responsividade detalhada e auditoria de acessibilidade além do smoke test.
