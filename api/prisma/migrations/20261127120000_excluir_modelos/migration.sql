-- Exclusão de modelos pela Gestão (o registro fica guardado).
ALTER TABLE "modelos" ADD COLUMN "excluido_em" TIMESTAMP(3),
ADD COLUMN "excluido_por" TEXT;
