# Preparação da migração Nerdora: Vercel + Cloudflare

Status: preparação técnica; nenhuma mudança de produção foi realizada.

## Objetivo e limites

- Manter a hospedagem atual funcionando durante toda a migração.
- Manter os dados existentes no Cloudflare D1 e os arquivos no R2.
- Preparar uma implantação independente na Vercel, inicialmente em Preview.
- Não alterar a branch `main`, os bancos, buckets, DNS ou configurações de produção nesta fase.
- Não copiar dados reais para ambientes de teste nem executar migrações destrutivas.

Branch de trabalho: `deploy/vercel-cloudflare-storage`.

## Diagnóstico confirmado

1. O projeto usa Vinext/Vite e o build atual termina com um artefato Worker; a Vercel está tratando o projeto como Next.js convencional e falha procurando `.next/routes-manifest.json`.
2. `db/index.ts` importa `env` de `cloudflare:workers` e fornece `DB` (D1) e `MEDIA` (R2).
3. Rotas como `/api/messages`, `/api/posts`, mídia, perfis, notificações e administração usam D1/R2 diretamente ou por meio de `app/social-server.ts`.
4. `app/push-server.ts`/rotas push também dependem de configuração privada do ambiente Worker.
5. O login social valida Firebase ID tokens no servidor.
6. A autenticação administrativa ChatGPT depende dos cabeçalhos `oai-authenticated-user-*`, injetados pelo ambiente de hospedagem atual. Esses cabeçalhos não podem ser considerados confiáveis quando enviados diretamente por um navegador ou por uma implantação Vercel comum.

## Arquitetura-alvo proposta

- **Vercel:** hospedar a aplicação web e seus recursos de interface.
- **Cloudflare Worker (API):** continuar sendo o único runtime com acesso direto aos bindings D1 e R2; concentrar as rotas de dados e mídia que hoje dependem de `cloudflare:workers`.
- **Firebase:** continuar como provedor de identidade social. O Worker valida o Firebase ID token em cada operação protegida.
- **Administração:** preservar o fluxo Firebase verificado que já existe. O fluxo SIWC/ChatGPT só poderá ser habilitado na nova implantação se houver uma forma oficial e verificável de transmitir a identidade; nunca confiar em cabeçalhos `oai-authenticated-user-*` sem validação criptográfica ou garantia do provedor.
- **Comunicação:** o navegador chama o endpoint HTTPS do Worker. CORS deve permitir somente os domínios oficiais da aplicação e os previews explicitamente autorizados. O CORS não substitui autenticação/autorização.
- **Segredos:** chaves VAPID e demais segredos permanecem em variáveis/segredos do Cloudflare Worker. Nenhum segredo administrativo ou token de serviço deve ser embutido no bundle do navegador.

A API Worker deve validar método, origem quando aplicável, token Firebase, limites de requisição e permissões de cada recurso. Uploads para R2 devem continuar passando pelo backend, com validação de tipo, tamanho e conteúdo.

## Inventário de dependências

| Área | Dependência atual | Tratamento na migração |
|---|---|---|
| Banco social | D1 via `db/index.ts` | Acesso exclusivo pelo Worker |
| Fotos e anexos | R2 via `getMediaBucket()` | Upload/download autenticado pelo Worker |
| Mensagens e publicações | D1 + R2 + `social-server.ts` | Migrar endpoints e regras em conjunto |
| Perfis, amizades e seguidores | D1 + identidade Firebase | Manter regras e validações no Worker |
| Notificações | D1 + push | Manter persistência e envio no Worker |
| Push | VAPID e ambiente Worker | Segredos somente no Cloudflare |
| Administração | Firebase e identidade ChatGPT hospedada | Firebase verificado; SIWC depende de integração confiável |
| Páginas renderizadas no servidor | Ainda requer inventário de imports de banco/auth | Não liberar Vercel até concluir auditoria SSR |

## Sequência segura de execução

### Etapa 1 — Preparação (este documento)
- Registrar arquitetura, dependências, riscos e critérios de aceite.
- Manter o trabalho isolado na branch de migração.

### Etapa 2 — Inventário completo
- Localizar todo import de `db`, `cloudflare:workers`, D1, R2 e identidade hospedada.
- Separar chamadas que ocorrem em Route Handlers das que ocorrem em Server Components, Server Actions ou módulos compartilhados.
- Mapear cada endpoint, método, autenticação, autorização, payload e resposta antes de movê-lo.

### Etapa 3 — API Cloudflare compatível
- Criar Worker/API sem alterar os recursos atuais.
- Reutilizar regras de negócio existentes, evitando duplicar lógica.
- Definir contrato versionado, CORS restrito, validação de entrada, limites e respostas de erro.
- Criar testes de contrato e testes locais com bindings de desenvolvimento isolados.

### Etapa 4 — Adaptador da aplicação
- Substituir somente os acessos de dados da nova implantação por chamadas à API.
- Não enviar credenciais de serviço ao cliente.
- Resolver SSR e autenticação antes de considerar o frontend compatível com Vercel.

### Etapa 5 — Validação
- Build reproduzível na Vercel Preview.
- Testar login/logout, perfil, feed, mensagens, anexos, imagens, notificações, push e administração.
- Confirmar que dados antigos continuam acessíveis e que nenhuma operação de teste grava no banco de produção.
- Testar CORS, chamadas sem token, token inválido, usuário suspenso, bloqueios e permissões administrativas.

### Etapa 6 — Liberação controlada
- Somente após aprovação explícita, configurar domínio/produção e planejar eventual corte.
- Manter plano de rollback para a hospedagem antiga.
- Não apagar nem desativar o ambiente antigo durante a validação.

## Critérios para considerar a preparação concluída

- [ ] Inventário de todas as referências diretas a D1/R2 e identidade hospedada.
- [ ] Contrato da API aprovado.
- [ ] Worker isolado criado sem bindings de produção.
- [ ] Testes automatizados de autenticação e autorização.
- [ ] Build e Preview Vercel validados.
- [ ] Testes funcionais de todas as áreas críticas.
- [ ] Plano de rollback documentado.

## Riscos e decisões em aberto

1. **SSR:** páginas ou componentes de servidor podem consultar D1 diretamente. É necessário inventariar esses usos antes de escolher se os dados serão carregados pelo navegador, por rotas server-side na Vercel ou por uma camada BFF.
2. **SIWC:** os cabeçalhos de identidade ChatGPT são específicos da hospedagem atual. Não há equivalência automática na Vercel. Não implementar fallback baseado em cabeçalhos fornecidos pelo cliente.
3. **CORS e cookies:** a autenticação Firebase por Bearer token é preferível para a API entre domínios; qualquer uso de cookies exigirá política explícita de SameSite/CSRF.
4. **Mídia:** respostas do R2 precisam manter autorização por usuário e cabeçalhos privados; não tornar objetos privados públicos para simplificar a migração.
5. **Dados:** nenhuma migração ou alteração de schema deve ser executada sem backup e plano de reversão.

## Regra de segurança

Não fazer deploy em produção, alterar DNS, modificar bindings reais, rodar migrações no D1 de produção ou desligar a hospedagem atual como parte da preparação. Essas ações exigem etapa própria, testes e autorização explícita.
