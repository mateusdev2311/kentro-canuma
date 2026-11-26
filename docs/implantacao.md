# Canumã × Kentro — implantação da demonstração

Duas extensões na instância `canuma.atenderbem.com` e um serviço no Doca que faz o trabalho pesado.

```
Kentro Canumã (navegador)                          Doca: canuma-servico (NestJS + Postgres)
┌────────────────────────────────────┐ omni.http  ┌──────────────────────────────────────────┐
│ canuma.orcamentos  (chatMenu, xl)  │──────────▶│ /auth (desafio pelo canal → JWT)         │
│  · lê chat, oportunidade, forms    │           │ /modelos  (14 modelos, com versão)       │
│  · crm.update (valor + "Sim")      │           │ /orcamentos (número AA-MM-NNN + PDF)     │
│  · chats.sendMessage (PDF + texto) │           │ /pdf/{token}/... (link público do PDF)   │
│ canuma.gestao (Dashboards, admin)  │──────────▶│ /gestao (métricas, paradas, linha base)  │
└────────────────────────────────────┘           └───────┬──────────────────────┬───────────┘
            ▲ nonce do login (canal da instalação)       │ POST /api/extensions │ MCP (leitura)
            └────────────────────────────────────────────┘ /{id}/channel        ▼ opportunities_list/get
                                                                         canuma.atenderbem.com/mcp
```

- **Nenhum segredo no navegador.** O login é o da POP Suporte: a extensão pede um desafio, o serviço manda um nonce pelo canal da instalação **só para aquele usuário**, a extensão devolve e recebe um JWT que fica só em memória. O papel vem da instalação: a de Gestão só é entregue a administradores.
- **A escrita no CRM sai da extensão**, com a permissão do atendente (`omni.crm.update`): valor da oportunidade e o campo `1b7cb670` = "Sim". O serviço não tem chave de escrita.
- **O painel só lê o CRM**, pelo MCP da instância com uma chave própria do serviço.
- As extensões são servidas pelo próprio serviço em `/extensao/{orcamentos,gestao}/manifest.json`.

## 1. Subir no Doca

| Campo | Valor |
|---|---|
| Tipo | API ou microsserviço (NestJS) |
| Pasta | `extensão-kentro/canuma` (o build precisa de `extension/` e `api/`) |
| Construir | `npm run build` → `dist/main.js` |
| Iniciar | `npm start` |
| Porta / verificação | 3000 / `GET /saude` |
| Memória / CPU | 512 MB / 0,5 |
| Banco | Postgres do painel "Bancos de dados", em **UTF8**, ligado ao projeto |
| Subdomínio | `https://canuma-servico.kentro.com.br` (é o `URL_PUBLICA`) |

Variáveis: veja [.env.example](../.env.example). Para a **primeira subida** bastam `DATABASE_URL`, `URL_PUBLICA` e `JWT_SEGREDO` (32+ caracteres aleatórios). Na subida o serviço aplica as migrações e carrega os 14 modelos.

## 2. Instalar as extensões na Canumã

Pelo MCP Kentro Canumã (`extension_installs_install`) ou em Configurações › Extensões instaladas › Instalar por URL:

1. **Orçamentos:** `{URL_PUBLICA}/extensao/orcamentos/manifest.json`. Para a demonstração, filtre para os usuários de teste (ex.: Administrador e quem vai apresentar).
2. **Gestão:** `{URL_PUBLICA}/extensao/gestao/manifest.json` (o manifest já restringe a administradores).
3. Gere o **token de publicação no canal** de cada instalação (Gestão de extensões, ou `extension_installs_rotate_token`). Ele aparece uma vez só.
4. No Doca, preencha e reinicie:
   - `INSTALACAO_ORCAMENTOS_ID` e `CANAL_TOKEN_ORCAMENTOS`;
   - `INSTALACAO_GESTAO_ID` e `CANAL_TOKEN_GESTAO`.

Sem esses quatro, as extensões abrem mas o login responde "serviço indisponível".

## 3. Leitura do CRM para o painel

Gere uma chave do MCP da instância Canumã só para o serviço e coloque em `KENTRO_MCP_CHAVE`. Sem ela, a Gestão mostra só os orçamentos gerados (aviso na tela).

## 4. Antes da demonstração

1. **Numeração:** em Gestão › Orçamentos › Numeração, avance para depois do último número que a equipe usou à mão neste mês (ex.: se o último foi 26-11-049, digite 50). Ela só avança, nunca volta.
2. **Oportunidade de teste:** crie uma oportunidade de teste no funil Qualificação, ligada a um contato de teste, e use só ela (a extensão grava o valor na oportunidade). Apague no final.
3. **E-mail do atendente na assinatura:** `EMAILS_ATENDENTES` (ex.: `{"514":"comercial1@canuma.com.br"}`). Quem não estiver na lista sai com `EMAIL_PADRAO`.
4. **Linha de base:** em Gestão › Visão geral, grave a linha de base (últimos 90 dias) **antes** de ligar as automações do projeto.

## Desenvolvimento

- `npm run db:local`: Postgres embutido (porta 54359).
- `npm test`: 28 testes, com Kentro falsa (canal e MCP): login pelo canal, modelos e versões, orçamento com PDF e link público, numeração concorrente, métricas, paradas e linha de base.
- `npm run build && npm run pdf:exemplo`: gera em `exemplos/` um PDF de cada modelo com dados fictícios.

## Pontos a confirmar na Kentro real

- **Contexto da oportunidade:** a extensão usa `omni.chatPanel.get()` (oportunidade do atendimento) e `omni.data.request('opportunities/{id}')` para ler os formulários. Se o recurso não estiver liberado, os campos vêm só do contato do chat e o atendente completa.
- **`chats.sendMessage` com `fileUrl`:** se a Kentro não aceitar o link do PDF como anexo, o atendente usa "Copiar link" e "Copiar mensagem".
- **Anexo na oportunidade:** o SDK não anexa arquivo em oportunidade. O PDF fica no serviço, com link na lista de orçamentos da Gestão.
- **`opportunityAction`:** ficou de fora. Contribuição de código não abre tela, e o botão no chat (`chatMenu`) cobre o fluxo.
- **Quem vê:** o painel só funciona pela instalação de Gestão (administradores). Um atendente não consegue sessão de admin pela extensão de Orçamentos.
