# Mapeamento dos modelos de orçamento – Canumã

Fonte: os 15 arquivos .docx em `modelos-orcamento/`, lidos em 26/11/2026.
Objetivo: definir os campos que a extensão `canuma.orcamentos` preenche e o que fica fixo em cada modelo.

## 1. Estrutura comum a todos os modelos

Todo orçamento tem as mesmas 7 partes, nesta ordem:

| # | Parte | Fixa ou variável |
|---|---|---|
| 1 | Cabeçalho do cliente (data, cliente, documento, endereço, contato, e-mail, nº do orçamento) | Variável |
| 2 | Bloco institucional ("Conheça o Programa de Uso Eficiente de Água Canumã…") | Fixo, mas só em alguns modelos (ver tabela 3) |
| 3 | "PROPOSTA DE TESTES: …" com título e lista do escopo | Fixo por modelo, com alguns campos dentro |
| 4 | Caixa de preço (caixa de texto azul): valor, condições de pagamento, validade, horário | Variável |
| 5 | Observações próprias do modelo (o que não testamos, taxas de retorno etc.) | Fixo por modelo, com valores editáveis |
| 6 | "CONDIÇÕES E TERMOS DE GARANTIA PARA REALIZAÇÃO DOS TESTES" | Fixo (praticamente igual em todos) |
| 7 | Assinatura: atendente, site, e-mail, telefones, Facebook | Variável (depende do atendente) |

Cabeçalho e rodapé do Word só têm imagens (logo e arte). Nenhum texto.
Cores usadas: títulos em azul `#4F81BD`, "PROPOSTA DE TESTES" em verde `#9BBB59`, destaque do programa em verde `#92D050`, assinatura em `#336EB4`.

## 2. Campos comuns (cabeçalho, caixa de preço e assinatura)

| Campo no documento | Variações de rótulo encontradas | Obrigatório | Origem no Kentro | Observação |
|---|---|---|---|---|
| Data | "São Paulo, 25 de Novembro de 2026" | Sim | Automática (data da geração, fuso SP) | Cidade fixa "São Paulo" em todos |
| Cliente | Cliente | Sim | Nome Completo (`00c8caa0`) ou nome do contato | |
| Documento | Documento, **CNPJ** (Gás) | Sim | CPF ou CNPJ (`bec364d0`) | Gás usa o rótulo "CNPJ" |
| Endereço | Endereço, **Endereço da obra** (Gás) | Sim | Endereço (`e11826b0`) + Cidade (`5c8acc30`) + Estado (`62cf6970`) | Nos exemplos inclui CEP e, às vezes, referência entre parênteses |
| Contato | Contato | Sim | Nome do contato + telefone do chat (ou `b4d87be0`) | Formato usado: "Roberto (11) 99374-0494" |
| Telefone | Telefone, **Telefone e E-mail** (modelos 10 e 14) | Não | Telefone do Cliente (`b4d87be0`) | Aparece separado em 6, 7, 8 e 9 |
| E-mail | E-mail | Não | E-mail (`b69c4bf0`) | |
| Acompanhamento | Acompanhamento | Não | Atendente digita | Quem acompanha os testes no local. Só aparece em 1, 2, 4, 7 e no exemplo preenchido |
| Nº do orçamento | Orçamento | Sim | Automático `AA-MM-NNN` | Confirmado nos exemplos: 25-05-135, 26-11-022, 26-11-049, 24-01-036 |
| Valor | Taxa, Valor, Valor dos testes, Taxa por dia de trabalho | Sim | Atendente digita | Rótulo depende do modelo (ver tabela 3) |
| Condições de pagamento | Condições de Pagamento | Sim | Atendente escolhe/digita | Opções vistas: boleto 1, 3 ou 7 dias após o trabalho; boleto a combinar; PIX ou depósito ao final dos testes; pagamento ao final do 1º dia |
| Validade | Validade da Proposta | Sim | Padrão 10 dias, editável | 15 dias no modelo 21. Falta em 6, 9, 23 e 4 |
| Horário de execução | (linha sem rótulo) | Sim | Padrão do modelo, editável | Vistos: "Segunda a sexta (8:00 às 18:00)", "Segunda a sábado (9:00 às 17:00)", "9 às 17:30", "Durante a semana em horário comercial", "aos domingos" |
| Atendente (assinatura) | — | Sim | Usuário logado (`omni.ready` → user) | Nomes vistos: Valéria Teodoro, Mario Borba, Flávia Fernandes Shiosawa, Ana Paula Rampim, Rafaela Ambrozio |
| E-mail do atendente | — | Sim | Tabela atendente → e-mail | comercial1@ (Valéria, Mario) e comercial3@ (Flávia, Ana Paula). Também aparece no termo de cancelamento |
| Telefones da assinatura | — | Sim | Fixo | **Dois conjuntos em uso**: (11) 94373-7770 / (19) 99830-1179 e (11) 5183-9800 / (19) 3318-1624. Confirmar qual vale |

Campos previstos na especificação que **não existem** em nenhum modelo: endereço de cobrança, responsável financeiro e telefone, observações técnicas. "Local detalhado da detecção" só existe nos modelos de infiltração (campo "Ambiente do teste").

## 3. Modelos e campos próprios de cada um

| Arquivo | Sigla (espec.) | Título da proposta | Bloco institucional | Rótulo do valor | Campos próprios do modelo | Padrões da caixa de preço |
|---|---|---|---|---|---|---|
| 1. Consumo Alto Residencial | C ALT | Detecção de vazamentos que causam excesso de consumo de água | Programa de Uso Eficiente | Taxa | — | Boleto 3 dias · 10 dias · Seg–sex 8–18h |
| 2. Consumo Alto Comercial | C ALT | Detecção de vazamentos de consumo alto de água | Programa de Uso Eficiente | Taxa | — (escopo inclui hidrante) | Boleto a combinar · 10 dias · Seg–sáb 9–17h |
| 10. Consumo Alto em Apartamento/Conjunto | C ALT | … de consumo alto de água em apartamento | Programa de Uso Eficiente | Taxa | — | PIX ou depósito ao final · 10 dias · Seg–sáb 9–17h |
| 23. Detecção Área comum | C ALT | Detecção de vazamentos de consumo alto de água | **Gestão de Consumo** | Taxa | — (escopo inclui área comum, torres e hidrante) | Boleto · sem validade · 9–17:30h |
| Consumo alto residêncial | C ALT | Detecção de vazamentos de água | Não tem | Taxa | — | Exemplo **preenchido** do modelo 1 (R$ 890,00, Seg–sáb 9–17h) |
| 7. Infiltração | INF | Detecção de vazamentos que causam infiltração | Programa de Uso Eficiente | Valor | **Ambiente do teste** (ex.: "Banheiro") | Boleto 3 dias · 10 dias · Seg–sex 8–18h |
| 21. Infiltração Noturno | INF | Detecção de vazamentos que causam infiltração | Não tem | Taxa + descrição | **Ambiente de testes** (ex.: "2 vestiários da quadra…"); **descrição do valor** ("valor para testes nos 2 vestiários") | Boleto 1 dia · **15 dias** |
| 6. Piscina | PISC | Detecção de vazamentos em tubulações de piscina | Programa de Uso Eficiente | Taxa | — (regras de limpeza e retorno 50% fixas) | Boleto a combinar · sem validade · Seg–sáb 9–17h |
| 8. Detecção de Gás | GÁS | Detecção de vazamento de gás | Não tem | Taxa | **Dias previstos** ("Estamos prevendo dois dias de serviços") | Boleto a combinar · 10 dias · Seg–sex 8–18h |
| 14. Teste Preventivo Residencial | PREV | Testes de estanqueidade em tubulações | Não tem | Valor dos testes | **Valor da ART**; **pavimentos a testar** (lista: Subsolo, Térreo, Anexo, 1º Pavimento); **taxa de retorno por período** (R$ 450,00) | Boleto 7 dias **e** "pagamento ao final do 1º dia" no mesmo texto · 10 dias · "durante a semana" |
| 4. Diagnóstico Cond. Verticais | DIAG | Diagnóstico de uso eficiente da água | **Gestão de Consumo** | Valor | **Dados do edifício**: torres, andares, coberturas, apartamentos por andar, banheiros por apartamento, banheiros na área comum, total de banheiros (calculável); **taxa mínima de retorno** (R$ 830,00) | Boleto a combinar · sem validade · Seg–sáb 9–17h |
| 5. Diagnóstico Comercial/Industrial | DIAG | Diagnóstico de uso consciente da água | Programa de Uso Eficiente | Taxa | **Taxa de deslocamento por integração** (mín. R$ 650,00); aviso opcional "fora do horário comercial, retorno 50%" | Boleto 1 dia · 10 dias · Seg–sáb |
| 9. Hidrante | HID | Detecção de vazamentos em tubulações de hidrante | Programa de Uso Eficiente | Taxa | **Dia de execução** ("Serviço a ser realizado aos domingos"); aviso "fora do horário comercial, retorno 50%" | Boleto 7 dias · sem validade |
| 20. Tempo de Trabalho – Infiltração | D TRAB | Serviços por tempo de trabalho | Não tem | Taxa por dia de trabalho | — | Boleto 7 dias após a detecção · 10 dias |
| 20.1 Tempo de Trabalho – Consumo | D TRAB | Serviços por tempo de trabalho | Não tem | Taxa por dia de trabalho | — (aviso fixo: sem jardinagem nem asfalto) | Boleto a combinar · 10 dias |
| *(não enviado)* | PUEA | Contrato anual PUEA / Individualização | — | — | — | — |

## 4. Termos e condições

O bloco "Condições e termos de garantia" é o mesmo texto em todos os modelos, com diferenças só de quebra de linha e pontuação. Campos dentro dele:

- **E-mail de cancelamento**: comercial1@ ou comercial3@, igual ao e-mail do atendente.
- **Prazo de cancelamento**: 05 horas, fixo.
- **Garantias**: 30 dias para detecção e 1 ano para reparo, fixas.

Diferenças reais:

- **Modelo 4** usa o título "Condições para realização dos testes" e acrescenta a taxa mínima de retorno (R$ 830,00).
- **Modelo 8 (Gás)** tem versão mais curta dos termos.

Proposta: guardar os termos como **um bloco único compartilhado**, versionado. Cada modelo guarda só o que tem de próprio.

## 5. Proposta de estrutura para a tabela `modelos`

- **Campos comuns** (seção 2): iguais para todos, pré-preenchidos do Kentro.
- **Campos próprios** (coluna "Campos próprios" da tabela 3): declarados no JSON `campos` de cada modelo, com tipo (texto, número, moeda, lista, data).
- **Padrões da caixa de preço**: valores iniciais editáveis por modelo (pagamento, validade, horário, rótulo do valor).
- **Blocos fixos**: institucional (Programa, Gestão ou nenhum), escopo, observações e termos compartilhados.

## 6. Problemas encontrados para levar à Canumã

1. **Dados reais de clientes nos modelos** (nome, CPF, CNPJ, telefone, e-mail): modelos 4, 5, 20.1, 21, 23 e "Consumo alto residêncial". Não usar esses dados na demonstração. Os modelos cadastrados no serviço devem ficar sem eles.
2. **Dois conjuntos de telefones** na assinatura. Qual está valendo?
3. **E-mail com erro de digitação** no modelo 10: `comercial1@camuna.com.br`.
4. **"vista técnica"** em vez de "visita técnica" no termo de cancelamento de todos os modelos.
5. **Validade da proposta ausente** nos modelos 4, 6, 9 e 23.
6. **Modelo 14 tem duas condições de pagamento conflitantes** (boleto 7 dias e pagamento ao final do 1º dia).
7. **"Infiltração Noturno" (21)** não tem nada no texto sobre período noturno. Confirmar a diferença para o modelo 7.
8. **Datas e anos fixos** dentro dos modelos ("de Janeiro de", "2023", "2026"): a extensão sempre gera a data.
9. **Numeração dos arquivos com lacunas** (3, 11 a 13, 15 a 19, 22). Pode haver mais modelos no OneDrive.
10. **Faltam**: contrato do PUEA/Individualização e Teste de Prumada.
11. **"Consumo alto residêncial"** é um orçamento preenchido do modelo 1, não um modelo novo. Serve como o "orçamento real de exemplo" pedido na especificação.
