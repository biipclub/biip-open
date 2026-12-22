<p align="center">
  <img src=".github/assets/arena.webp" alt="A arena do biip.club trocando de tema: Olimpo, pôr do sol, Porto, Eclipse, noite e dia" width="100%" />
</p>

<h1 align="center">biip.club</h1>

<p align="center">
  <b>Outras comunidades têm um grupo e um link do Meet.<br />A gente tem um coliseu, dois gladiadores e um demônio de fogo na porta do WhatsApp.</b>
</p>

<p align="center">
  A casa de quem vende online: evento ao vivo, palco pra apresentar seu projeto e as gravações do que já rolou.<br />
  Tudo em pixel art. Nada disso era necessário. Foi por isso que a gente fez.
</p>

<p align="center">
  <a href="https://biip.club"><b>Entrar na arena</b></a> ·
  <a href="#rodando">Rodar</a> ·
  <a href="#subindo-o-seu">Subir a sua</a> ·
  <a href="#contribuindo">Contribuir</a>
</p>

---

## Sete temas, zero moderação

Trocar de tema aqui não é trocar duas cores. Muda o cenário, o pano, o botão, a porta, a luz e o bicho que mora dentro dela.

| tema           | o que esperar                                 | como ele chega na tela       |
| -------------- | --------------------------------------------- | ---------------------------- |
| **Dia**        | coliseu, confete e um legionário animado      | tempestade de areia          |
| **Olimpo**     | mármore, hera e um anjinho com plano de saúde | as nuvens fecham             |
| **Pôr do sol** | feira, tocha e show ao vivo no portão         | cortina de teatro            |
| **Noite**      | lanterna, fogos e um castelinho astrônomo     | um círculo de luar           |
| **Porto**      | madeira molhada, chuva e peixe pulando        | uma onda leva a página       |
| **Tempestade** | igual ao Porto, só que com raiva              | um raio racha a tela ao meio |
| **Eclipse**    | lava, pano queimado e olhos que te seguem     | pega fogo. literalmente      |

<img src=".github/assets/panos.webp" alt="O pano da entrada em três temas: festa, queimado e pôr do sol" width="100%" />

## Bate antes de entrar

<img src=".github/assets/login.webp" alt="A tela de login em seis temas: coliseu, templo, barraca de feira, torre, placa de navio e pedra vulcânica" width="100%" />

O login é um campo de email. Um. A gente fez um templo grego em volta dele.

Chega um código de 6 números e acabou: não tem senha pra você esquecer, nem "deve conter um caractere especial e o nome do seu primeiro cachorro".

## As portas têm vida

<img src=".github/assets/portas.webp" alt="A porta do grupo em seis temas, cada uma com um personagem diferente dentro" width="100%" />

Passa o mouse e alguém atende. O pescador boia, o músico toca, o demônio encara o seu cursor.

O portão do meio só abre quando tem evento. Se você clicar antes, a grade cai com tudo e levanta poeira. A gente viu que você tentou.

No chão, dois gladiadores duelam o dia inteiro, sem salário. Clica na areia que eles vão até lá brigar perto de você.

## A sala

<img src=".github/assets/sala.webp" alt="A sala ao vivo com vídeo, controles em pixel art e chat" width="100%" />

É uma videochamada de verdade, só que ninguém pede pra você "compartilhar a agenda do time".

- **Vídeo, tela, chat, reações e enquete**
- **Duas filas pra quem levanta a mão:** perguntar ou apresentar. Ninguém atropela ninguém
- **Quadro de ideias**, onde o feedback mora em vez de se perder no chat
- **Pix dentro da call**, porque elogio não paga boleto
- **Gravação** com capítulos e resumo

## As gravações

<img src=".github/assets/gravacoes.webp" alt="A página de gravações, com o convidado no palco e cartões em rolo de filme" width="100%" />

<p align="center"><img src=".github/assets/elenco.webp" alt="Os quatro convidados em pixel art" width="70%" /></p>

Quem já subiu no palco ganhou versão em pixel. Eles respiram, seguem o seu mouse e recebem a luz do tema de baixo pra cima, como todo vilão de filme bom.

## O seu castelinho

<img src=".github/assets/perfil.webp" alt="A tela de perfil, com as peças do personagem" width="100%" />

Você é um castelo. Não faz pergunta.

São 39 peças e 7 cores: capacete, toga, capa, lira, coruja e um par de asinhas que ninguém consegue justificar. Tem um botão **Sortear** pra quem trava até escolhendo pizza.

## Por baixo da areia

<img src=".github/assets/arquitetura.webp" alt="Arquitetura: apps/web fala com apps/api, que usa RoomKeeper, D1, R2, Browser Rendering e Realtime" width="100%" />

Parece brincadeira por cima. Por baixo é sério:

- **As regras da sala moram no `RoomCore`**, uma classe pura: entra uma mensagem, sai o que mandar e pra quem. Dá pra testar a sala inteira sem abrir um WebSocket.
- **O `RoomKeeper`** é um Durable Object que só cuida de conexão e memória.
- **Cada botão é desenhado na hora**, no tamanho exato, e guardado. Sem imagem esticada, sem linha de 1px no meio.
- **O cenário é renderizado na resolução da sua tela**, e o parallax anda em pixel inteiro.
- **Pediu menos movimento no sistema?** A arena respeita e para quieta.

```
apps/
  api/      Worker: login, rotas, salas e migrations
  web/      a arena
    features/start        temas, panos, cenários, botões e transições
    features/home         portas, portão e gladiadores
    features/room         a sala ao vivo
    features/recordings   palco, elenco e player
    features/profile      o castelinho
packages/
  shared/   tipos, protocolo e regras da sala
```

**Feito com** React 19, TanStack Router e Query, Tailwind 4, Motion, Hono, Cloudflare Workers, D1, R2, Durable Objects e Realtime. E canvas. Muito canvas.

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

Antes de enviar, roda `npm run format`, `npm run check` e `npx vitest run`. Um tema novo é sempre bem-vindo, contanto que tenha alguém morando dentro da porta.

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

[MIT](LICENSE). Pega, usa, muda, constrói o seu coliseu. Só avisa pra gente ir visitar.
