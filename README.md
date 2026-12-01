# Central das Parceiras

CRM para agência de influenciadoras: parceiras e funil, rodadas de stories com lucro por dia, níveis automáticos (Nova, Prata, Ouro), ações do dia geradas pelos dados, financeiro com DRE e caixa, formulário público de cadastro e modelos de mensagem.

Feito com React + Vite + Tailwind. Os dados ficam no Supabase (nuvem, com login) ou, sem configuração, no navegador.

## Telas

- **Início**: meta do mês, lucro real, caixa, ações do dia geradas pelos dados e a rotina do dia (muda na segunda, quarta, sexta e no fim do mês).
- **Agenda**: semana de stories em calendário. O botão *Montar semana* sugere quem chamar (Ouro e Fundadoras primeiro, respeitando o descanso de cada uma), agenda os dias e copia as propostas e os números.
- **Rede**: parceiras esfriando, sem WhatsApp, listas de transmissão por nível, indicações e histórico de contatos.
- **Conteúdo**: roteiros das campanhas (com retorno de cada um), calendário de posts da Comunidade, prova social e ideias.
- **Prospecção**: perfis do Instagram da agência, contador de abordagens com limite diário e quem veio de cada perfil. Quando um perfil cai, mostra quem ficou sem WhatsApp.
- **/kit**: Kit da Parceira, página pública com como funciona, exemplos, Clube, indicação, cadastro e termo de aceite.
- **Parceiras**: tabela com lucro, ROI, custo por jogador e sinal de tendência. O perfil de cada uma tem gráfico de retorno por dia, rodadas editáveis, teto de cachê, onboarding e dados.
- **Funil**: kanban por etapa, arrastando os cards.
- **Rodadas**: lançamento rápido do faturamento e dos jogadores de cada dia de story.
- **Financeiro**: resultado do mês (faturamento → custo do produto → cachês → custos → lucro → pró-labore), caixa diário e lucro por parceira.
- **Ajustes**: margem, meta, lucro mínimo, modelos de mensagem, link do formulário e backup.

## Colocar no ar (Vercel, grátis)

1. Entre em [vercel.com](https://vercel.com) com o GitHub e clique em **Add New → Project**.
2. Escolha este repositório. A Vercel detecta o Vite sozinha: é só clicar em **Deploy**.
3. Para salvar na nuvem, faça o passo abaixo e cadastre as duas variáveis em **Settings → Environment Variables**. Depois faça um novo deploy.

Sem o Supabase o sistema funciona, mas os dados ficam só no navegador em que você usar, e o formulário de cadastro não funciona.

## Ativar a nuvem (Supabase, grátis)

1. Crie um projeto em [supabase.com](https://supabase.com).
2. Abra **SQL Editor → New query**, cole o conteúdo de `supabase/schema.sql` e clique em **Run**.
3. Em **Project Settings → API**, copie a *Project URL* e a chave *anon public*.
4. Na Vercel, cadastre:
   - `VITE_SUPABASE_URL` = Project URL
   - `VITE_SUPABASE_ANON_KEY` = chave anon
5. Faça um novo deploy, abra o site e crie sua conta na tela de login.
6. Depois de criar sua conta, em **Authentication → Sign In / Providers**, desative *Allow new users to sign up*. Assim ninguém mais cria acesso ao seu CRM.

## Atualizações

Quando uma versão nova pedir mudanças no banco, rode de novo o `supabase/schema.sql` inteiro no SQL Editor. Ele pode ser rodado várias vezes sem apagar nada.

## Rodar no computador

```bash
npm install
npm run dev
```
