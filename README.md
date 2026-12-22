<p align="center">
  <img src=".github/assets/hero.svg" alt="biip club" width="100%" />
</p>

<p align="center">
  <a href="https://biip.club">biip.club</a>
  ·
  <a href="https://www.biip.club">www.biip.club</a>
</p>

O **biip club** é a comunidade de quem vende online. O app é uma arena romana em pixel art: tem evento ao vivo com vídeo, fila pra perguntar ou apresentar, e as gravações do que já rolou.

Ele roda na Cloudflare: um Worker, um banco D1, um bucket R2 e um Durable Object por sala. O vídeo passa pelo SFU do Cloudflare Realtime.

## O que tem dentro

**Arena.** A porta do meio abre quando tem evento ao vivo. Fora disso, mostra quanto falta pro próximo e deixa colocar na agenda.

**Sala.** Vídeo em grade, compartilhar tela, chat, reações, enquete e duas filas: perguntar e apresentar.

**Gravações.** Feitas no navegador do host e enviadas em partes direto pro R2.

**Perfil.** Cada pessoa tem um castelinho em pixel art e escolhe capacete, lança, roupa e outras peças.

**Administração.** Uma tela só pra começar e encerrar evento, moderar a sala, cuidar dos vídeos e das pessoas e mudar o clima.

## Como funciona

<p align="center">
  <img src=".github/assets/architecture.svg" alt="arquitetura do biip club" width="100%" />
</p>

A regra da sala mora no `RoomCore` (`packages/shared`), que é uma classe pura: recebe mensagem, devolve o que mandar e pra quem. O `RoomKeeper` só cuida do transporte e da hibernação. Por isso a lógica de palco, voto, quadro e enquete tem teste sem precisar de WebSocket nem de Worker.

O cliente não guarda estado da sala. Ele aplica o que o servidor manda num store pequeno com `useSyncExternalStore`, e a mídia fica numa camada separada que reaproveita a mesma faixa quando o palco, a grade e o mini player pedem a mesma pessoa.

## Rodando

Precisa de Node 22+.

```bash
npm install
cp apps/api/.dev.vars.example apps/api/.dev.vars   # põe seu email em ADMINS
npm run db:local
npm run build
npm run dev:api    # Worker em :8787
npm run dev        # site em :4420, em outro terminal
```

Sem `RESEND_API_KEY`, o código de login sai no terminal do `npm run dev:api`. Sem as chaves do Realtime a sala abre, mas o vídeo não sai.

| script           | o que faz                   |
| ---------------- | --------------------------- |
| `npm run check`  | TypeScript nos três pacotes |
| `npm test`       | testes das regras da sala   |
| `npx vitest run` | todos os testes             |
| `npm run format` | Prettier                    |
| `npm run deploy` | build e `wrangler deploy`   |

Os botões de som `impostor`, `dexter`, `faaah` e `chocado` vêm mudos. Pra usar, coloque os seus arquivos em `apps/web/public/sons/<nome>.mp3`.

## Subindo o seu

```bash
npx wrangler d1 create connect                 # copia o id pros dois wrangler.toml
npx wrangler r2 bucket create connect-files
npm run db:remote
npm run deploy
```

Troque o email de `ADMINS` nos dois `wrangler.toml`: quem entra pela primeira vez com um desses emails já nasce admin. O `wrangler.toml` da raiz vale no deploy; o de `apps/api` é só pro ambiente local.

As chaves entram como secret, nunca no código:

```bash
npx wrangler secret put REALTIME_APP_ID
npx wrangler secret put REALTIME_APP_TOKEN
npx wrangler secret put RESEND_API_KEY
npx wrangler secret put EMAIL_FROM            # domínio verificado no Resend
npx wrangler secret put ABACATEPAY_API_KEY    # opcional: Pix dentro da sala
npx wrangler secret put WHATSAPP_GROUP_URL    # opcional: convite do grupo
npx wrangler secret put POSTHOG_PROJECT_KEY   # opcional: métricas
```

## Estrutura

```
apps/
  api/      Worker: auth, routes, realtime (Durable Object + proxy do SFU), migrations
  web/      app: app (router), components, features/*, lib, styles
packages/
  shared/   tipos, protocolo da sala, RoomCore
```

## Licença

[MIT](LICENSE)
