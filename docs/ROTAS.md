# Documentação de Rotas - DRMConnect

## Visão Geral

Todas as rotas do projeto utilizam o método **GET** (SPA - Single Page Application). O roteamento é feito no lado do cliente via React Router v6.

---

## Tabela de Rotas

| Path | Componente | Protegida (PrivateRoute) | Descrição |
|------|------------|-------------------------|-----------|
| `/` | `Inicial` | Não | Página inicial pública. Redireciona para `/home` se o usuário já estiver logado |
| `/login` | `Login` | Não | Página de login |
| `/cadastro` | `Cadastro` | Não | Página de cadastro de novos usuários |
| `/resetSenha` | `ResetSenha` | Não | Página de recuperação de senha |
| `/termos` | `TermosDeUso` | Não | Página de termos de uso |
| `/home` | `Home` | **Sim** | Feed principal do usuário logado |
| `/home/seuUser` | `PaginaDeUsuario` | **Sim** | Perfil do próprio usuário logado |
| `/feedback` | `Feedback` | **Sim** | Página para envio de feedback |
| `/feed/:id` | `PerguntaClicada` | **Sim** | Detalhes de uma pergunta/postagem específica |
| `/perfil/:id` | `PaginaDeUsuario` | **Sim** | Perfil de outro usuário (público para usuários logados) |
| `/noticias` | `PaginaNoticias` | **Sim** | Página de notícias/comunicados |
| `*` (catch-all) | `NotFound` | Não | Página 404 - rota não encontrada |

---

## Rotas Similares: `/home/seuUser` e `/perfil/:id`

Ambas as rotas utilizam o mesmo componente: **`PaginaDeUsuario`**

### `/home/seuUser`
- Rota fixa, sem parâmetros
- Exibe o perfil do **próprio usuário logado**
- Acesso direto pelo menu do usuário
- O componente detecta que é o próprio usuário e exibe opções de edição

### `/perfil/:id`
- Rota dinâmica com parâmetro `:id` (ID do usuário)
- Exibe o perfil de **qualquer usuário** (incluindo o próprio)
- Usada ao clicar no nome/avatar de outro usuário no feed
- O componente recebe o `id` via `useParams()` e busca os dados do usuário correspondente

### Comportamento Interno do `PaginaDeUsuario`
```jsx
// Lógica simplificada do componente
const { id } = useParams(); // undefined em /home/seuUser, string em /perfil/:id
const isOwnProfile = !id || id === currentUser.id;

if (isOwnProfile) {
  // Mostra botões de edição, configurações, etc.
} else {
  // Mostra botão de seguir, informações públicas apenas
}
```

---

## Comportamento do `vercel.json` (Rewrite para SPA)

O arquivo `vercel.json` na raiz do projeto contém:

```json
{
  "rewrites": [
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

### Como funciona:

1. **Requisição direta a uma rota** (ex: usuário acessa `https://app.com/perfil/123` via browser ou refresh)
   - O servidor Vercel não encontra arquivo estático em `/perfil/123`
   - O rewrite redireciona **internamente** para `/index.html`
   - O React carrega e o **React Router** assume, lendo `window.location.pathname`
   - O React Router renderiza o componente correto (`PaginaDeUsuario` com `id=123`)

2. **Navegação interna** (ex: usuário clica em link `<Link to="/perfil/123">`)
   - Não há requisição ao servidor
   - React Router intercepta e renderiza o componente diretamente

3. **Rotas não encontradas** (catch-all `*`)
   - Se a rota não corresponder a nenhuma definida no `<Routes>`
   - O React Router renderiza `<NotFound />`
   - **Não há redirect no servidor** - a URL permanece a mesma (ex: `/rota-inexistente`)
   - Isso permite que o usuário veja a URL inválida e possa corrigir manualmente

### Importante:
- O rewrite **não altera a URL** no navegador
- O status HTTP retornado é **200 OK** (não 404)
- A página 404 é renderizada **no lado do cliente** pelo React
- Para SEO/metadados de 404 reais, seria necessário configurar headers no `vercel.json` ou usar Edge Functions

---

## Ordem das Rotas no `<Routes>`

A ordem **importa** no React Router v6. As rotas são avaliadas sequencialmente:

1. Rotas estáticas exatas (`/`, `/login`, `/cadastro`, etc.)
2. Rotas com parâmetros (`/feed/:id`, `/perfil/:id`)
3. **Catch-all (`*`) SEMPRE por último**

```jsx
<Routes>
  <Route path="/" element={...} />
  <Route path="/login" element={...} />
  {/* ... outras rotas estáticas ... */}
  <Route path="/feed/:id" element={...} />
  <Route path="/perfil/:id" element={...} />
  <Route path="*" element={<NotFound />} />  {/* SEMPRE ÚLTIMA */}
</Routes>
```

Se o catch-all não for o último, ele capturará todas as rotas seguintes.

---

## Proteção de Rotas (`PrivateRoute`)

O componente `PrivateRoute` (`src/components/hooks/PrivateRouter.jsx`) verifica:

1. **`loading`**: Se `true`, renderiza estado de loading (não bloqueia nem permite)
2. **`user`**: Se `null`/`undefined` após loading, redireciona para `/login`
3. **Autenticado**: Renderiza o componente filho (`children`)

```jsx
<PrivateRoute user={user} loading={loading}>
  <ComponenteProtegido />
</PrivateRoute>
```

Rotas públicas **não** usam `PrivateRoute`.

---

## Fluxo de Autenticação Inicial (`/`)

A rota raiz `/` tem lógica especial no `App.jsx`:

```jsx
<Route path="/" element={
  loading ? (
    <LoadingScreen />
  ) : user ? (
    <Navigate to="/home" replace />
  ) : (
    <Inicial />
  )
} />
```

- **Carregando**: Mostra "Autenticando sessão..."
- **Logado**: Redireciona para `/home` (com `replace` para não poluir histórico)
- **Não logado**: Mostra página `Inicial` (landing page pública)