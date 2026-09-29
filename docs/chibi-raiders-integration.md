# Nerdora Chibi Raiders — integração v1

O Nerdora é a identidade principal. O Chibi Raiders continua funcionando standalone, mas quando aberto em `/mundo-nerd/chibi-raiders` recebe perfil, save em nuvem e sincronização de conquistas sem criar outra conta.

## Bridge

Protocolo: `postMessage` com `protocol: 1`.

Jogo → Nerdora:
- `NERDORA_CHIBI_READY`
- `NERDORA_CHIBI_SAVE`
- `NERDORA_CHIBI_ACHIEVEMENTS`
- `NERDORA_CHIBI_CONTEXT_ACK`
- `NERDORA_CHIBI_STATE`

Nerdora → jogo:
- `NERDORA_CHIBI_CONTEXT`
- `NERDORA_CHIBI_SAVE_ACK`
- `NERDORA_CHIBI_REQUEST_STATE`

## Backend

- `GET /api/games/chibi-raiders/save`
- `POST /api/games/chibi-raiders/save`
- `POST /api/profile/game-achievements` com `source: "chibi-raiders"`

O save usa revisão otimista. O jogo compara o score de progresso antes de restaurar a nuvem para não substituir um save local superior.

## Banco

Aplicar `drizzle/0018_chibi_raiders_game_save.sql` antes da publicação em produção.

## Build do jogo

`https://raw.githack.com/pereiradanielc54-blip/Nerdora-player/chibi-raiders-live/builds/v10.0.1.html?embed=nerdora`

A build foi publicada sem alterar o launcher standalone/PWA enquanto a integração é validada.
