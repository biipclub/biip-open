<p align="center">
  <img src="apps/web/public/og/comunidade.png" alt="biip.club: a comunidade de quem vende online, toda semana, ao vivo e de graça" width="100%" />
</p>

<h1 align="center">biip.club</h1>

<p align="center">
  <b>A casa de quem vende online.</b><br />
  A um clique da página inicial você está na call: mostra seu projeto, tira dúvida e pega feedback ao vivo.
</p>

<p align="center">
  <a href="https://biip.club"><b>Entrar na call</b></a> ·
  <a href="#rodando">Rodar</a> ·
  <a href="#subindo-o-seu">Subir o seu</a> ·
  <a href="#contribuindo">Contribuir</a>
</p>

---

## Como é

O visual é quente e arredondado, em amarelo mostarda, com o Biipo, um castelinho de massinha. Tem tema claro e escuro.

- **A página inicial é o mural.** Um quadro de cortiça onde todo mundo cola recado. O da administração fica por cima, e só ela tira.
- **Entrar na call é rápido.** Você entra com o email, recebe um código de 6 números, libera câmera e microfone e pronto. Não tem senha.
- **A sala fica sempre aberta.** Chegou alguém, está ao vivo. Ninguém precisa apertar "começar".
- **O perfil é um nome.** Só isso.

## A sala

<img src="apps/web/public/og/call.png" alt="Entra na call: quem vende online se encontra aqui" width="100%" />

- **Vídeo, tela, chat, reações e enquete**
- **Duas filas pra quem levanta a mão:** perguntar ou apresentar
- **Quadro de ideias**, pra o feedback não se perder no chat
- **Pix dentro da call**, pra apoiar quem está apresentando
- **Gravação** com capítulos e resumo

A administração fica em `/admin`: modera e encerra a sala, e cuida dos eventos, dos vídeos e das pessoas.

## Por baixo

```mermaid
flowchart LR
  web["apps/web<br/>React, TanStack, Motion"] -->|"/api e WebSocket"| api["apps/api<br/>Worker com Hono"]
  web -->|WebRTC| rt["Realtime<br/>vídeo e áudio"]
  api --> rt
  api --> keeper["RoomKeeper<br/>um Durable Object por sala"]
  keeper --> core["packages/shared<br/>RoomCore: as regras da sala"]
  api --> d1[("D1<br/>pessoas, eventos, sessões")]
  api --> r2[("R2<br/>vídeos e imagens")]
  api --> br["Browser Rendering<br/>prints dos projetos"]
```

- **As regras da sala moram no `RoomCore`**, uma classe pura: entra uma mensagem, sai o que mandar e pra quem. Dá pra testar a sala inteira sem abrir um WebSocket.
- **O `RoomKeeper`** é um Durable Object que só cuida de conexão e memória.

```
apps/
  api/      Worker: login, rotas, salas e migrations
  web/      o site
    features/wall         o mural, que é a página inicial
    features/start        a porta da call
    features/room         a espera e a sala ao vivo
    features/recordings   lista de gravações e player
    features/admin        sala, eventos, vídeos e pessoas
packages/
  shared/   tipos, protocolo e regras da sala
```

**Feito com** React 19, TanStack Router e Query, Tailwind 4, Motion, Hono, Cloudflare Workers, D1, R2, Durable Objects e Realtime.

## Rodando

Precisa de Node 22 ou mais novo, e de uns dois minutos.

```bash
git clone https://github.com/biipclub/biip-open.git
cd biip-open
npm install
cp apps/api/.dev.vars.example apps/api/.dev.vars   # põe seu email em ADMINS
npm run db:local
npm run build
npm run dev:api
```

Em outro terminal:

```bash
npm run dev
```

Abre `http://localhost:4420`. Sem a chave do Resend, o código de login aparece no terminal da API. Sem as chaves do Realtime, a sala abre, mas o vídeo não sai.

| comando          | o que faz                                   |
| ---------------- | ------------------------------------------- |
| `npm run check`  | confere os tipos                            |
| `npm test`       | testa as regras da sala                     |
| `npx vitest run` | testa tudo                                  |
| `npm run format` | arruma a formatação e evita discussão no PR |

Os botões de som `impostor`, `dexter`, `faaah` e `chocado` vêm mudos. Pra usar, coloque os seus arquivos em `apps/web/public/sons/<nome>.mp3`.

## Subindo o seu

<p align="center">
  <a href="https://deploy.workers.cloudflare.com/?url=https://github.com/biipclub/biip-open"><img src="https://deploy.workers.cloudflare.com/button" alt="Deploy to Cloudflare" /></a>
</p>

O botão copia o projeto pro seu GitHub, cria o banco, o bucket e as salas na sua conta da Cloudflare e publica. Antes de clicar, deixe pronto:

1. O **R2 ativado** na sua conta da Cloudflare. Ela pode pedir um cartão, mesmo no plano grátis.
2. Uma chave do [Resend](https://resend.com/api-keys), que manda o código de login. Sem ela ninguém entra.
3. Um app do [Cloudflare Realtime](https://dash.cloudflare.com/?to=/:account/realtime/sfu), se quiser vídeo na sala.

Na tela, troque `ADMINS` pelo seu email. O remetente que já vem em `EMAIL_FROM` só entrega no email da sua conta do Resend: serve pra você testar. Pra abrir pra mais gente, verifique um domínio no Resend e use um endereço dele.

<details>
<summary><b>Prefiro pelo terminal</b></summary>

```bash
npx wrangler d1 create connect
npx wrangler r2 bucket create connect-files
```

No `wrangler.toml` da raiz, coloque o id do banco e o seu email em `ADMINS`. O de `apps/api` só vale no seu computador. Depois:

```bash
npm run build
npm run deploy
npx wrangler secret put RESEND_API_KEY
npx wrangler secret put REALTIME_APP_ID
npx wrangler secret put REALTIME_APP_TOKEN
```

</details>

Opcionais, com `npx wrangler secret put NOME` ou no painel da Cloudflare:

| nome                  | pra quê            |
| --------------------- | ------------------ |
| `ABACATEPAY_API_KEY`  | Pix dentro da sala |
| `WHATSAPP_GROUP_URL`  | convite do grupo   |
| `POSTHOG_PROJECT_KEY` | métricas           |

## Contribuindo

Achou um bug? Abre uma issue. Teve uma ideia? Abre também. Já fez? Manda o PR.

Antes de enviar, roda `npm run format`, `npm run check` e `npx vitest run`.

## Quem fez isso

<table>
  <tr>
    <td align="center" width="50%">
      <a href="https://github.com/tanashic0dex"><img src="https://github.com/tanashic0dex.png?size=160" width="96" alt="tanashic0dex" /></a><br />
      <b><a href="https://github.com/tanashic0dex">tanashic0dex</a></b><br />
      olhou um botão pronto e disse "tá uma merda, refaz". Umas quarenta vezes. Tinha razão.
    </td>
    <td align="center" width="50%">
      <a href="https://github.com/bolodissenoura"><img src="https://github.com/bolodissenoura.png?size=160" width="96" alt="bolodissenoura" /></a><br />
      <b><a href="https://github.com/bolodissenoura">Daniel, o bolodissenoura</a></b><br />
      acordou um dia, transformou o site num coliseu e foi dormir. Ninguém pediu. Todo mundo gostou.
    </td>
  </tr>
</table>

## Licença

[MIT](LICENSE). Pega, usa, muda, constrói o seu. Só avisa pra gente ir visitar.
