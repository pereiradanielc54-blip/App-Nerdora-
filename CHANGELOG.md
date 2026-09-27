# Nerdora — atualização social

## Status entre amigos e mural
- Status agora é obrigatoriamente visível apenas para Amigos (seguimento mútuo), inclusive quando um cliente antigo tenta enviar outra opção de público.
- Publicações comuns começam com “Seguidores e amigos” e aparecem no feed de quem segue o autor; ainda é possível escolher Todos, somente Amigos ou Somente eu.
- O perfil próprio ganhou um Mural com suas publicações permanentes, e a aba Publicações dos perfis públicos passou a se chamar Mural.
- Status não é misturado ao Mural: ele continua na faixa temporária do feed e desaparece após 24 horas.
- Testes cobrem acesso negado a visitante e seguidor unilateral, acesso de amigo, mídia protegida, notificações somente aos amigos e presença das publicações no mural/feed.

## Etapa 4 — perfil público e edição dedicada
- O perfil próprio agora é uma visualização limpa, com acesso principal para uma página exclusiva de edição; perfis de outras pessoas não recebem esse botão.
- Foto e capa têm prévia local antes do envio. Nome público, `@usuario`, bio, moldura, tema/efeito, capa/fundo e badge são revisados na mesma tela e confirmados por “Salvar alterações”.
- A edição de `@usuario` mantém a restrição de unicidade no banco e informa “Este nome de usuário já está em uso.” quando houver conflito.
- Privacidade existente de listas e mensagens, notificações e redução de movimento foi incorporada à tela sem duplicar campos.
- Perfis alheios mantêm Seguir/Seguindo/Amigos e Mensagem, agora também com Compartilhar.
- Testes isolados cobrem autorização do proprietário, conflito de username, nome/bio com emoji, foto, capa e os elementos essenciais da nova navegação.

## Etapa 2 — seguidores e busca de pessoas
- A aba inferior Amigos foi substituída por Buscar, dedicada a perfis; Explorar continua exclusivo para animes e obras.
- Pesquisa por nome público e `@usuario`, sugestões de perfis, foto, moldura equipada e estado Seguir/Seguindo.
- Seguidores, Seguindo e Amigos agora têm contadores clicáveis no perfil pessoal e nos perfis públicos, com listas navegáveis.
- Seguir e deixar de seguir atualizam a interface sem recarregar a página e persistem na tabela social já existente.
- Amigos nesta etapa é uma visualização de seguimento mútuo; nenhuma nova estrutura ou automação de amizade foi criada.
- Testes de integração cobrem seguir/deixar de seguir, contadores, três listas, pesquisa por nome/@usuário e os destinos Buscar/Explorar.

## Etapa 3 — Amigos por seguimento mútuo
- Amigos é calculado diretamente pela existência dos dois seguimentos; nenhuma relação nova ou dado duplicado foi criado.
- O estado do perfil agora mostra `Seguir`, `Seguindo` ou `Amigos` conforme a relação atual.
- Deixar de seguir remove imediatamente a amizade calculada e a pessoa deixa a lista de Amigos.
- Testes cobrem ausência de relação, cada direção unilateral, reciprocidade e quebra da reciprocidade.

## Entregue
- Feed real, sem autores nem contadores demonstrativos. Seguindo cronológico, Para você priorizando obras das listas, publicações salvas e paginação.
- Seguir/deixar de seguir; amizade mútua. Conversão não destrutiva das amizades aceitas existentes quando o usuário acessa as funções sociais.
- Curtidas, comentários/respostas, salvar, republicar, compartilhar link, editar, fixar e excluir publicações. Enquetes com um voto por pessoa e avaliações de animes.
- Publicações/status com seleção de público, vinculação de anime por provedor e atalhos de câmera para foto/vídeo. Arquivos validados por assinatura e tamanho.
- Perfis com abas, seguidores, amigos, listas/favoritos/avaliações conforme privacidade, temas públicos e prévia antes de aplicar.
- Dez temas de cor gratuitos, efeitos de aura/partículas para temas de raridade superior e redução de movimento.
- Progresso real de episódios, nota, datas, favorito independente, marcação de abandono e notas privadas em dados persistentes.
- Mensagens privadas de texto, indicador de leitura e restrições de destinatário. Conversas atualizadas por consulta periódica.
- Notificações de seguidores, posts/status, curtidas, comentários, menções, republicações, conquistas e administração; leitura individual e preferências.
- Bloqueio, denúncia, moderação de posts, suspensão de contas, papéis administrativos, registro de ações e extrato de moedas.
- Recompensas e compras protegidas contra reenvios concorrentes; checagem de posse de molduras/temas no servidor.
- Mídia de status deixa de ser servida após a expiração; mesmo controle de público no feed, interações e entrega dos arquivos.
- Cache offline restrito a recursos públicos estáticos; limpeza do cache legado.
- Modelo `media_items` com tipo, provedor e ID externo; catálogo conectado permanece de animes.

## Validação
- TypeScript sem erros e build de produção.
- `node --experimental-vm-modules scripts/test-social.mjs`: integração dos handlers com SQLite em memória e identidades/arquivos de teste isolados. Abrange migrações, público/amigos/privado, bloqueio, autoria, reações idempotentes, comentários, votos, mensagens, notas privadas, expiração de mídia, propriedade de temas e recompensa única.
- Prévia no navegador: navegação, carregamento do catálogo, estado vazio e exigência de login. Não substitui teste em celulares físicos e autenticação real com múltiplas contas.

## Limites desta entrega
- Notificações são internas, consultadas com o app aberto. Push com o app fechado precisa de integração e configuração próprias.
- Conversas diretas são de texto; anexos, áudio, chamadas e grupos não fazem parte desta entrega.
- O esquema permite outros tipos de mídia; fontes de filmes e séries ainda não estão conectadas.
- A personalização usa molduras/temas/capas e conquista em destaque. Inventários independentes de efeitos, fundos e pacotes ainda não foram implantados.
- Exclusão de posts remove sua mídia. Status expirados ficam inacessíveis, mas a limpeza física periódica do armazenamento ainda precisa de agendamento.
- Conquistas gerais são calculadas no servidor. Conquistas isekai usam classificação de título exato do provedor; podem demorar quando o catálogo externo estiver indisponível.

As migrações são aditivas e preservam contas, listas, molduras e conteúdo anteriores. Os testes não alteram dados de produção.

## Nerdora Admin — painel dedicado
- Acesso separado em /admin, manifesto e instalação próprios; entrada com Firebase (e-mail verificado/Google) ou identidade ChatGPT já autorizada. Permissões verificadas no servidor.
- Indicadores reais de perfis, atividade, publicações, pendências e obras administradas.
- Curadoria persistente do catálogo: criação manual, importação, edição de ficha/imagens/trailer/temporadas/links, rascunhos, ocultação, revisões e restauração. Correções aplicadas à pesquisa, detalhes e seleção de anime para posts.
- Gestão de usuários por conta, moedas, molduras, missões e suspensão; gestão de links e denúncias com registro de motivos.
- Testes isolados de autorização, catálogo, conflitos, restauração, vínculos, contagens e ações administrativas. Tela pública de entrada e manifesto verificados no navegador. Instalação física em Android/iOS e login da conta real não foram executados pelo agente.

## Correção da instalação e presentes
- Cliente administrativo em origem independente, conectado às APIs originais com autenticação e CORS restrito. Instalação do painel não depende do manifesto do app social.
- Conexão Google por janela da origem já autorizada, com destinatário/origem/nonce verificados; sessão Firebase própria no painel.
- Aba visível Moedas e presentes, acesso direto pelo início, busca por e-mail/usuário e ações explícitas de presentear moldura e tema ou dar/retirar moedas.
- Testes de CORS, destinatário exato, concessão/revogação e liberação das 30 molduras.

## Perfil — Etapa 1 visual
- Recomposta a tela do próprio perfil conforme a referência: capa ampla, foto e moldura maiores sobre a capa, câmera compacta, identidade, bio e badge agrupados.
- Cards Na lista, Concluídos e Otaku Coins reorganizados em grade responsiva, sem mudanças de banco ou recursos sociais.
- Molduras renderizadas por inteiro com área livre e encaixe interno individual da foto. Verificado em larguras de 340, 600 e 1000 px, sem corte ou rolagem horizontal no cartão.
