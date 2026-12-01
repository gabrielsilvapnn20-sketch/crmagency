# Central das Parceiras

CRM para agência de influenciadoras: cadastro e funil das parceiras, rodadas de stories com lucro e ROI por dia, níveis do Clube de Parceiras, financeiro com caixa e meta mensal, e mensagens prontas para o WhatsApp.

É uma página única (`index.html`), sem build e sem dependências.

## Como hospedar

**GitHub Pages (grátis):**
1. No GitHub, abra o repositório → **Settings** → **Pages**.
2. Em *Source*, escolha **Deploy from a branch**, branch `main`, pasta `/ (root)` e salve.
3. Em 1 ou 2 minutos o site fica em `https://<seu-usuario>.github.io/crmagency/`.

**Vercel ou Netlify (grátis):** importe este repositório e publique. Não precisa configurar nada: não tem comando de build e a pasta de saída é a raiz.

## Onde ficam os dados (importante)

Nesta versão, os dados ficam salvos **no navegador** de quem usa (localStorage):

- O que você lança no PC **não aparece no celular**, e vice-versa.
- Se limpar os dados do navegador ou usar aba anônima, **perde tudo**.
- Por isso, use o **backup** (aba Financeiro → Baixar backup) com frequência. Para levar os dados para outro aparelho, use *Restaurar backup* nele.

O próximo passo é ligar a um banco de dados na nuvem (por exemplo, o Supabase, que tem plano grátis) com login. Assim os dados sincronizam entre PC e celular.

## Estrutura

- `index.html`: a página inteira (HTML, CSS e JavaScript).
- As configurações (margem, meta, saldo inicial, bônus de indicação) ficam na aba **Financeiro**.
