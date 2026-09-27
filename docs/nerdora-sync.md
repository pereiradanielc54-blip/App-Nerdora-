# Nerdora Sync — integração com o Nerdora

## Objetivo

O Nerdora Sync é uma função das configurações da conta Nerdora. O protótipo Android continua isolado no repositório privado `pereiradanielc54-blip/sync` enquanto o Nerdora principal ainda é web/PWA. Quando o Nerdora virar APK, os serviços nativos de mídia serão incorporados ao aplicativo principal sem transformar o Sync em um app separado.

## Fluxo atual no Nerdora

Perfil → engrenagem da foto → Configurações → Nerdora Sync.

A tela possui:

- Sincronização automática: salva a preferência da conta e prepara a integração nativa futura.
- Importar histórico: aceita JSONs exportados pelo Nerdora Sync, reconhece títulos, resolve obras no catálogo e atualiza listas/progresso.
- Progresso sincronizado: mostra as obras vinculadas e o estado atual.

## Regras de listas

- Uma obra com reprodução detectada e ainda incompleta entra em `watching`.
- Uma obra só entra em `completed` quando o catálogo possui total de episódios e o último episódio foi concluído (ou chegou ao limiar de 90%).
- Uma obra concluída nunca é rebaixada por um evento posterior incompleto.
- Ao sincronizar, a obra é removida de `planned`.
- O número de episódios concluídos nunca diminui.

## Ligação com o catálogo

A importação tenta primeiro correspondência exata/por aliases com o catálogo já carregado. Títulos que não estiverem no recorte local são resolvidos pelo mesmo ecossistema de catálogo usado pelo Nerdora (AniList), com comparação conservadora antes de atualizar a conta.

Registros que não podem ser ligados com segurança ficam como não reconhecidos e não alteram listas.

## Página do anime

Quando existe progresso do Sync para uma obra, a página do anime mostra um cartão Nerdora Sync com:

- serviço de origem;
- episódio atual;
- progresso do episódio quando disponível;
- progresso geral aproximado da obra;
- estado Assistindo/Assistido.

## Banco

Tabelas:

- `nerdora_sync_settings`
- `nerdora_sync_progress`

O endpoint autenticado é `/api/sync`.
O resolvedor de títulos é `/api/sync/resolve`.

## Ponte Android futura

O APK deve manter a estratégia definida no protótipo:

1. usuário ativa Nerdora Sync;
2. Android fornece metadados disponíveis pela MediaSession;
3. o módulo nativo normaliza `provider`, `mediaId`, episódio, posição/duração e progresso;
4. o Nerdora envia o evento autenticado para `/api/sync`;
5. o backend atualiza progresso/listas;
6. a notificação do Sync aparece apenas durante uma reprodução reconhecida.

Acessibilidade não é requisito da sincronização diária. Qualquer importação histórica que dependa dela deve continuar separada, opcional, explicada ao usuário e temporária.

## Privacidade

O fluxo normal não deve solicitar senha, cookie ou token do serviço de streaming, nem capturar áudio/vídeo, contornar DRM ou acessar banco privado de outro aplicativo.
