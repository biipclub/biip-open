<p align="center">
  <a href="https://biip.club">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset=".github/assets/entrada-noite.webp" />
      <img src=".github/assets/entrada-dia.webp" alt="biip.club: o coliseu em pixel art, com o botão Entrar na arena" width="100%" />
    </picture>
  </a>
</p>

<p align="center">
  <b>A comunidade de quem vende online, dentro de uma arena romana em pixel art.</b><br />
  Evento ao vivo, fila pra perguntar ou apresentar, e as gravações do que já rolou.
</p>

<p align="center">
  <a href="https://biip.club">Site</a> ·
  <a href="#rodando">Rodar</a> ·
  <a href="#subindo-o-seu">Subir com um clique</a> ·
  <a href="#contribuindo">Contribuir</a>
</p>

## A arena

<img src=".github/assets/arena.webp" alt="A arena com três portas: grupo do WhatsApp, evento e gravações" width="100%" />

São três portas. A do meio fica com a grade abaixada até o evento começar, e mostra quanto tempo falta. A da esquerda leva pro grupo do WhatsApp, e a da direita, pras gravações.

## A sala

<img src=".github/assets/sala.webp" alt="Sala ao vivo com cinco pessoas, chat e controles" width="100%" />

Vídeo, tela compartilhada, chat, reações e enquete. Quem levanta a mão escolhe a fila: **perguntar** ou **apresentar**.

## Os castelinhos

<p align="center"><img src=".github/assets/personagens.webp" alt="Sete castelinhos com roupas romanas diferentes" width="100%" /></p>

Cada pessoa tem o seu. Dá pra trocar a cor, o capacete, a roupa, a capa e o que ele leva na mão. Tudo é desenhado em código, pixel por pixel.

<table>
  <tr>
    <td width="50%"><img src=".github/assets/perfil.webp" alt="Tela de perfil com as peças do personagem" /></td>
    <td width="50%"><img src=".github/assets/gravacoes.webp" alt="Página de gravações com capas em pixel art" /></td>
  </tr>
  <tr>
    <td align="center"><b>Perfil</b><br />monta o personagem</td>
    <td align="center"><b>Gravações</b><br />o que já rolou na arena</td>
  </tr>
</table>

## O clima

<img src=".github/assets/clima.webp" alt="Tela de administração com os climas" width="100%" />

Dia, sol forte, pôr do sol, noite, nublado, chuva e tempestade. O admin muda o céu de todo mundo pela administração, que também começa e encerra o evento, modera a sala e cuida dos vídeos e das pessoas.

## Por baixo da areia

<img src=".github/assets/arquitetura.webp" alt="Arquitetura: apps/web fala com apps/api, que usa RoomKeeper, D1, R2, Browser Rendering e Realtime" width="100%" />

As regras da sala moram no `RoomCore`, uma classe pura: recebe uma mensagem e devolve o que mandar e pra quem. O `RoomKeeper` só cuida da conexão. Por isso dá pra testar a sala sem WebSocket nem Worker.

```
apps/
  api/      Worker: login, rotas, salas e migrations
  web/      o site: arena, sala, gravações, perfil e administração
packages/
  shared/   tipos, protocolo e regras da sala
```

## Rodando

Precisa de Node 22 ou mais novo.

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

| comando          | o que faz                 |
| ---------------- | ------------------------- |
| `npm run check`  | confere os tipos          |
| `npm test`       | testes das regras da sala |
| `npx vitest run` | todos os testes           |
| `npm run format` | arruma a formatação       |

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

Abre uma issue contando a ideia ou o problema, ou manda direto um PR. Antes de enviar, rode `npm run format`, `npm run check` e `npx vitest run`.

## Licença

[MIT](LICENSE)
