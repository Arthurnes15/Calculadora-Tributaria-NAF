-- DropForeignKey
ALTER TABLE "calculos" DROP CONSTRAINT "calculos_userId_fkey";

-- CreateTable
CREATE TABLE "simulacoes" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "profissaoId" TEXT NOT NULL,
    "faturamento" DOUBLE PRECISION NOT NULL,
    "custos" DOUBLE PRECISION,
    "impostoPF" DOUBLE PRECISION NOT NULL,
    "impostoPJ" DOUBLE PRECISION NOT NULL,
    "melhorOpcao" TEXT NOT NULL,
    "economiaMensal" DOUBLE PRECISION NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "simulacoes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "profissoes" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "usaFatorR" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "profissoes_pkey" PRIMARY KEY ("id")
);

INSERT INTO "profissoes" ("id", "nome", "usaFatorR")
VALUES
    (gen_random_uuid()::text, 'Psicólogo', false),
    (gen_random_uuid()::text, 'Arquiteto', false),
    (gen_random_uuid()::text, 'Advogado', false),
    (gen_random_uuid()::text, 'Médico', true),
    (gen_random_uuid()::text, 'Dentista', true);

DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM "calculos"
        WHERE lower(trim("tipoProfissao")) NOT IN (
            'psicologo', 'psicólogo', 'arquiteto', 'advogado',
            'medico', 'médico', 'dentista'
        )
    ) THEN
        RAISE EXCEPTION 'A tabela calculos contém profissões sem correspondência em profissoes.';
    END IF;
END $$;

INSERT INTO "simulacoes" (
    "id",
    "userId",
    "profissaoId",
    "faturamento",
    "custos",
    "impostoPF",
    "impostoPJ",
    "melhorOpcao",
    "economiaMensal",
    "createdAt"
)
SELECT
    c."id",
    c."userId",
    p."id",
    c."faturamento",
    c."custos",
    c."impostoPF",
    c."impostoPJ",
    c."melhorOpcao",
    c."economiaMensal",
    c."createdAt"
FROM "calculos" c
JOIN "profissoes" p ON p."nome" = CASE lower(trim(c."tipoProfissao"))
    WHEN 'psicologo' THEN 'Psicólogo'
    WHEN 'psicólogo' THEN 'Psicólogo'
    WHEN 'arquiteto' THEN 'Arquiteto'
    WHEN 'advogado' THEN 'Advogado'
    WHEN 'medico' THEN 'Médico'
    WHEN 'médico' THEN 'Médico'
    WHEN 'dentista' THEN 'Dentista'
END;

DROP TABLE "calculos";

-- CreateTable
CREATE TABLE "tributos" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "esfera" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tributos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "faixas_tributo" (
    "id" TEXT NOT NULL,
    "tributoId" TEXT NOT NULL,
    "vigenciaInicio" DATE NOT NULL,
    "vigenciaFim" DATE,
    "limiteInferior" DECIMAL(12,2) NOT NULL,
    "limiteSuperior" DECIMAL(12,2),
    "aliquota" DECIMAL(9,6) NOT NULL,
    "parcelaDeduzir" DECIMAL(12,2) NOT NULL DEFAULT 0,

    CONSTRAINT "faixas_tributo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "aliquotas_tributo" (
    "id" TEXT NOT NULL,
    "tributoId" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "regime" TEXT NOT NULL DEFAULT 'GERAL',
    "atividade" TEXT NOT NULL DEFAULT 'GERAL',
    "base" TEXT,
    "descricao" TEXT,
    "aliquota" DECIMAL(9,6) NOT NULL,
    "vigenciaInicio" DATE NOT NULL,
    "vigenciaFim" DATE,

    CONSTRAINT "aliquotas_tributo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "valores_fixos_tributo" (
    "id" TEXT NOT NULL,
    "tributoId" TEXT NOT NULL,
    "aliquota" DECIMAL(9,6) NOT NULL,
    "periodicidade" TEXT NOT NULL,
    "vigenciaInicio" DATE NOT NULL,
    "vigenciaFim" DATE,

    CONSTRAINT "valores_fixos_tributo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "municipios" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "uf" CHAR(2) NOT NULL,

    CONSTRAINT "municipios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "iss_aliquotas" (
    "id" TEXT NOT NULL,
    "municipioId" TEXT NOT NULL,
    "profissaoId" TEXT NOT NULL,
    "aliquota" DECIMAL(9,6),
    "valorFixoAnual" DECIMAL(12,2),
    "vigenciaInicio" DATE NOT NULL,
    "vigenciaFim" DATE,

    CONSTRAINT "iss_aliquotas_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "profissoes_nome_key" ON "profissoes"("nome");

-- CreateIndex
CREATE UNIQUE INDEX "tributos_codigo_key" ON "tributos"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "aliquotas_tributo_tributoId_tipo_regime_atividade_vigenciaI_key" ON "aliquotas_tributo"("tributoId", "tipo", "regime", "atividade", "vigenciaInicio");

-- CreateIndex
CREATE UNIQUE INDEX "iss_aliquotas_municipioId_profissaoId_vigenciaInicio_key" ON "iss_aliquotas"("municipioId", "profissaoId", "vigenciaInicio");

-- AddForeignKey
ALTER TABLE "simulacoes" ADD CONSTRAINT "simulacoes_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "simulacoes" ADD CONSTRAINT "simulacoes_profissaoId_fkey" FOREIGN KEY ("profissaoId") REFERENCES "profissoes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "faixas_tributo" ADD CONSTRAINT "faixas_tributo_tributoId_fkey" FOREIGN KEY ("tributoId") REFERENCES "tributos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "aliquotas_tributo" ADD CONSTRAINT "aliquotas_tributo_tributoId_fkey" FOREIGN KEY ("tributoId") REFERENCES "tributos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "valores_fixos_tributo" ADD CONSTRAINT "valores_fixos_tributo_tributoId_fkey" FOREIGN KEY ("tributoId") REFERENCES "tributos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "iss_aliquotas" ADD CONSTRAINT "iss_aliquotas_municipioId_fkey" FOREIGN KEY ("municipioId") REFERENCES "municipios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "iss_aliquotas" ADD CONSTRAINT "iss_aliquotas_profissaoId_fkey" FOREIGN KEY ("profissaoId") REFERENCES "profissoes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ============================================================
-- CHECKS: valores controlados (espelham as constantes do seed)
-- ============================================================

-- Esfera
ALTER TABLE "tributos"
  ADD CONSTRAINT "chk_tributos_esfera"
  CHECK ("esfera" IN ('FEDERAL', 'ESTADUAL', 'MUNICIPAL'));

-- Regime, atividade e tipo
ALTER TABLE "aliquotas_tributo"
  ADD CONSTRAINT "chk_aliquotas_regime"
  CHECK ("regime" IN ('GERAL', 'SIMPLES_NACIONAL', 'LUCRO_PRESUMIDO', 'LUCRO_REAL', 'PESSOA_FISICA')),
  ADD CONSTRAINT "chk_aliquotas_atividade"
  CHECK ("atividade" IN ('GERAL', 'SERVICOS', 'HOSPITALAR', 'COMERCIO_INDUSTRIA')),
  ADD CONSTRAINT "chk_aliquotas_tipo"
  CHECK ("tipo" IN ('ALIQUOTA', 'ADICIONAL', 'PRESUNCAO'));

-- Periodicidade
ALTER TABLE "valores_fixos_tributo"
  ADD CONSTRAINT "chk_valores_fixos_periodicidade"
  CHECK ("periodicidade" IN ('MENSAL', 'ANUAL'));

-- ============================================================
-- CHECKS: percentuais em fração (0 a 1; 0.01 = 1%)
-- ============================================================

ALTER TABLE "faixas_tributo"
  ADD CONSTRAINT "chk_faixas_aliquota"
  CHECK ("aliquota" BETWEEN 0 AND 1);

ALTER TABLE "aliquotas_tributo"
  ADD CONSTRAINT "chk_aliquotas_aliquota"
  CHECK ("aliquota" BETWEEN 0 AND 1);

ALTER TABLE "valores_fixos_tributo"
  ADD CONSTRAINT "chk_valores_fixos_aliquota"
  CHECK ("aliquota" BETWEEN 0 AND 1);

-- aliquota é opcional no ISS (pode haver só valor fixo anual); NULL passa no CHECK
ALTER TABLE "iss_aliquotas"
  ADD CONSTRAINT "chk_iss_aliquota"
  CHECK ("aliquota" BETWEEN 0 AND 1);
