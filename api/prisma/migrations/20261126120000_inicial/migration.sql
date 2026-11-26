-- CreateTable
CREATE TABLE "modelos" (
    "id" TEXT NOT NULL,
    "sigla" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "tipo" TEXT NOT NULL DEFAULT 'orcamento',
    "ordem" INTEGER NOT NULL DEFAULT 0,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "versao_atual" INTEGER NOT NULL,
    "atualizado_em" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "modelos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "modelo_versoes" (
    "modelo_id" TEXT NOT NULL,
    "versao" INTEGER NOT NULL,
    "conteudo" JSONB NOT NULL,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "criado_por" TEXT,

    CONSTRAINT "modelo_versoes_pkey" PRIMARY KEY ("modelo_id","versao")
);

-- CreateTable
CREATE TABLE "sequencias" (
    "ano_mes" TEXT NOT NULL,
    "ultimo_numero" INTEGER NOT NULL,

    CONSTRAINT "sequencias_pkey" PRIMARY KEY ("ano_mes")
);

-- CreateTable
CREATE TABLE "orcamentos" (
    "numero" TEXT NOT NULL,
    "modelo_id" TEXT NOT NULL,
    "modelo_versao" INTEGER NOT NULL,
    "oportunidade_id" INTEGER,
    "chat_id" INTEGER,
    "contato_telefone" TEXT,
    "cliente" TEXT NOT NULL,
    "campos" JSONB NOT NULL,
    "valor_centavos" INTEGER NOT NULL,
    "atendente_id" TEXT NOT NULL,
    "atendente_nome" TEXT,
    "pdf" BYTEA NOT NULL,
    "token_pdf" TEXT NOT NULL,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "gravado_no_crm" BOOLEAN NOT NULL DEFAULT false,
    "gravado_no_crm_em" TIMESTAMP(3),
    "enviado_em" TIMESTAMP(3),

    CONSTRAINT "orcamentos_pkey" PRIMARY KEY ("numero")
);

-- CreateTable
CREATE TABLE "metricas_cache" (
    "chave" TEXT NOT NULL,
    "resultado" JSONB NOT NULL,
    "calculado_em" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "metricas_cache_pkey" PRIMARY KEY ("chave")
);

-- CreateTable
CREATE TABLE "linha_base" (
    "id" SERIAL NOT NULL,
    "criada_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "criada_por" TEXT,
    "inicio" TEXT NOT NULL,
    "fim" TEXT NOT NULL,
    "metricas" JSONB NOT NULL,

    CONSTRAINT "linha_base_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "orcamentos_token_pdf_key" ON "orcamentos"("token_pdf");

-- CreateIndex
CREATE INDEX "orcamentos_criado_em_idx" ON "orcamentos"("criado_em");

-- CreateIndex
CREATE INDEX "orcamentos_oportunidade_id_idx" ON "orcamentos"("oportunidade_id");

-- AddForeignKey
ALTER TABLE "modelo_versoes" ADD CONSTRAINT "modelo_versoes_modelo_id_fkey" FOREIGN KEY ("modelo_id") REFERENCES "modelos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
