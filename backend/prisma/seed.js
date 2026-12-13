/**
 * Seed dos parâmetros tributários.
 *
 * Onde cada dado fica:
 *  - FaixaTributo:     IRPF, Simples Nacional (Anexos III, IV e V), IRPJ (15% + adicional) e INSS
 *  - AliquotaTributo:  CSLL (alíquota) e percentuais de presunção de IRPJ e CSLL (Lucro Presumido)
 *  - ValorFixoTributo: CBS e IBS
 *  - IssAliquota:      ISS de Fortaleza/CE por profissão
 *
 * Convenções:
 *  - Percentuais em fração (1% = 0.01), sempre como STRING para o Prisma
 *    converter em Decimal sem passar por ponto flutuante.
 *  - Faixas progressivas (IRPF, Simples, IRPJ): a faixa vale quando
 *    limiteInferior < base <= limiteSuperior (limiteSuperior null = sem teto).
 *  - INSS: não é progressivo. A base de contribuição é "travada" entre
 *    limiteInferior (salário mínimo) e limiteSuperior (teto): clamp(base, inf, sup).
 *  - AliquotaTributo identifica cada linha por (tipo, regime, atividade, vigência).
 *    O código deve buscar por esses campos, nunca por `descricao`.
 *  - O seed é reexecutável: faz upsert do Tributo (por codigo) e recria os
 *    registros filhos do tipo gerenciado por cada função.
 *
 */

const prisma = require('../src/config/prisma');
const { CSLL_ALIQUOTAS } = require('../src/constants/aliquotasCSLL');
const { ISS_FORTALEZA } = require('../src/constants/aliquotasISS');
const { IRPF_FAIXAS } = require('../src/constants/faixasPF');
const { IRPJ_FAIXAS_MENSAL } = require('../src/constants/faixasPJ');
const { IRPJ_PRESUNCOES } = require('../src/constants/presuncoesPJ');
const {
  SIMPLES_ANEXO_III,
  SIMPLES_ANEXO_IV,
  SIMPLES_ANEXO_V,
} = require('../src/constants/tabelaSimplesNacional');
const { Esfera, Periodicidade } = require('../src/constants/aspectosTributos');
const {
  INSS_NORMAL,
  INSS_SIMPLIFICADO,
  INSS_BAIXA_RENDA_MEI,
  INSS_PRO_LABORE,
} = require('../src/constants/valoresInss');
const { VIGENCIA } = require('../src/constants/vigenciaParametrosTributarios');
const { PROFISSOES } = require('../src/constants/profissoes');

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function upsertTributo(tx, { codigo, nome, esfera }) {
  return tx.tributo.upsert({
    where: { codigo },
    update: { nome, esfera },
    create: { codigo, nome, esfera },
  });
}

async function seedTributoComFaixas(
  tributoInfo,
  faixas,
  vigenciaInicio,
  vigenciaFim = null,
) {
  await prisma.$transaction(async (tx) => {
    const tributo = await upsertTributo(tx, tributoInfo);

    await tx.faixaTributo.deleteMany({ where: { tributoId: tributo.id } });
    await tx.faixaTributo.createMany({
      data: faixas.map(
        ([limiteInferior, limiteSuperior, aliquota, parcelaDeduzir]) => ({
          tributoId: tributo.id,
          vigenciaInicio,
          vigenciaFim,
          limiteInferior,
          limiteSuperior,
          aliquota,
          parcelaDeduzir,
        }),
      ),
    });
  });
  console.log(`${tributoInfo.codigo}: ${faixas.length} faixa(s)`);
}

/**
 * Recria as linhas de AliquotaTributo do tributo.
 * Com `limparFaixas`, remove também faixas antigas do mesmo tributo (útil quando
 * o tributo migrou de FaixaTributo para AliquotaTributo, como a CSLL).
 */
async function seedTributoComAliquotas(
  tributoInfo,
  aliquotas,
  vigenciaInicio,
  { limparFaixas = false } = {},
) {
  await prisma.$transaction(async (tx) => {
    const tributo = await upsertTributo(tx, tributoInfo);

    if (limparFaixas) {
      await tx.faixaTributo.deleteMany({ where: { tributoId: tributo.id } });
    }

    await tx.aliquotaTributo.deleteMany({ where: { tributoId: tributo.id } });
    await tx.aliquotaTributo.createMany({
      data: aliquotas.map((aliquota) => ({
        tributoId: tributo.id,
        tipo: aliquota.tipo,
        regime: aliquota.regime,
        atividade: aliquota.atividade,
        base: aliquota.base ?? null,
        descricao: aliquota.descricao ?? null,
        aliquota: aliquota.aliquota,
        vigenciaInicio,
        vigenciaFim: null,
      })),
    });
  });
  console.log(
    `${tributoInfo.codigo}: ${aliquotas.length} alíquota(s)/presunção(ões)`,
  );
}

async function seedTributoFixo(
  tributoInfo,
  { aliquota, periodicidade, vigenciaInicio, vigenciaFim },
) {
  await prisma.$transaction(async (tx) => {
    const tributo = await upsertTributo(tx, tributoInfo);

    await tx.valorFixoTributo.deleteMany({ where: { tributoId: tributo.id } });
    await tx.valorFixoTributo.create({
      data: {
        tributoId: tributo.id,
        aliquota,
        periodicidade,
        vigenciaInicio,
        vigenciaFim,
      },
    });
  });
  console.log(`${tributoInfo.codigo}: valor fixo ${aliquota}`);
}

// Profissões cadastradas no sistema (os nomes devem coincidir com os de ISS_FORTALEZA)
async function seedProfissoes() {
  for (const profissao of PROFISSOES) {
    const existente = await prisma.profissao.findFirst({
      where: { nome: { equals: profissao.nome, mode: 'insensitive' } },
    });
    if (!existente) {
      await prisma.profissao.create({
        data: { nome: profissao.nome, usaFatorR: profissao.usaFatorR },
      });
    }
  }
  console.log(`${PROFISSOES.length} profissões cadastradas`);
}

async function seedIssFortaleza() {
  let municipio = await prisma.municipio.findFirst({
    where: { nome: 'Fortaleza', uf: 'CE' },
  });
  if (!municipio) {
    municipio = await prisma.municipio.create({
      data: { nome: 'Fortaleza', uf: 'CE' },
    });
  }

  for (const { profissao: nomeProfissao, aliquota } of ISS_FORTALEZA) {
    const profissao = await prisma.profissao.findFirst({
      where: { nome: { equals: nomeProfissao, mode: 'insensitive' } },
    });
    if (!profissao) {
      const existentes = await prisma.profissao.findMany({
        select: { nome: true },
      });
      throw new Error(
        `Profissão "${nomeProfissao}" não encontrada. Cadastradas: ${existentes.map((profissao) => profissao.nome).join(', ') || '(nenhuma)'}`,
      );
    }

    await prisma.issAliquota.upsert({
      where: {
        municipioId_profissaoId_vigenciaInicio: {
          municipioId: municipio.id,
          profissaoId: profissao.id,
          vigenciaInicio: VIGENCIA.ISS,
        },
      },
      update: { aliquota, valorFixoAnual: null },
      create: {
        municipioId: municipio.id,
        profissaoId: profissao.id,
        aliquota,
        valorFixoAnual: null,
        vigenciaInicio: VIGENCIA.ISS,
      },
    });
  }
  console.log(`ISS Fortaleza/CE: ${ISS_FORTALEZA.length} profissões`);
}

// ---------------------------------------------------------------------------
// Execução
// ---------------------------------------------------------------------------
async function main() {
  // IRPF
  await seedTributoComFaixas(
    {
      codigo: 'IRPF',
      nome: 'Imposto de Renda Pessoa Física (tabela mensal)',
      esfera: Esfera.FEDERAL,
    },
    IRPF_FAIXAS,
    VIGENCIA.IRPF,
  );

  // Simples Nacional
  await seedTributoComFaixas(
    {
      codigo: 'DAS_ANEXO_III',
      nome: 'Simples Nacional - Anexo III',
      esfera: Esfera.FEDERAL,
    },
    SIMPLES_ANEXO_III,
    VIGENCIA.SIMPLES,
  );
  await seedTributoComFaixas(
    {
      codigo: 'DAS_ANEXO_IV',
      nome: 'Simples Nacional - Anexo IV',
      esfera: Esfera.FEDERAL,
    },
    SIMPLES_ANEXO_IV,
    VIGENCIA.SIMPLES,
  );
  await seedTributoComFaixas(
    {
      codigo: 'DAS_ANEXO_V',
      nome: 'Simples Nacional - Anexo V',
      esfera: Esfera.FEDERAL,
    },
    SIMPLES_ANEXO_V,
    VIGENCIA.SIMPLES,
  );

  // IRPJ: alíquota e adicional em faixas; presunções em AliquotaTributo
  const irpj = {
    codigo: 'IRPJ',
    nome: 'IRPJ - Lucro Presumido',
    esfera: Esfera.FEDERAL,
  };
  await seedTributoComFaixas(irpj, IRPJ_FAIXAS_MENSAL, VIGENCIA.IRPJ);
  await seedTributoComAliquotas(irpj, IRPJ_PRESUNCOES, VIGENCIA.IRPJ);

  // CSLL: alíquota geral e presunções em AliquotaTributo
  await seedTributoComAliquotas(
    {
      codigo: 'CSLL',
      nome: 'CSLL - Contribuição Social sobre o Lucro Líquido',
      esfera: Esfera.FEDERAL,
    },
    CSLL_ALIQUOTAS,
    VIGENCIA.CSLL,
    { limparFaixas: true },
  );

  // INSS: contribuinte individual, facultativo e MEI
  await seedTributoComFaixas(
    {
      codigo: 'INSS_PLANO_NORMAL',
      nome: 'INSS - Plano normal 20% (contribuinte individual e facultativo)',
      esfera: Esfera.FEDERAL,
    },
    INSS_NORMAL,
    VIGENCIA.INSS,
  );
  await seedTributoComFaixas(
    {
      codigo: 'INSS_PRO_LABORE',
      nome: 'INSS - Pró-Labore 11% (sócio)',
      esfera: Esfera.FEDERAL,
    },
    INSS_PRO_LABORE,
    VIGENCIA.INSS,
  );
  await seedTributoComFaixas(
    {
      codigo: 'INSS_PLANO_SIMPLIFICADO',
      nome: 'INSS - Plano simplificado 11% (contribuinte individual e facultativo)',
      esfera: Esfera.FEDERAL,
    },
    INSS_SIMPLIFICADO,
    VIGENCIA.INSS,
  );
  await seedTributoComFaixas(
    {
      codigo: 'INSS_BAIXA_RENDA_MEI',
      nome: 'INSS - 5% (facultativo baixa renda e MEI)',
      esfera: Esfera.FEDERAL,
    },
    INSS_BAIXA_RENDA_MEI,
    VIGENCIA.INSS,
  );

  // CBS e IBS: alíquotas de teste da reforma tributária (2026)
  await seedTributoFixo(
    {
      codigo: 'CBS',
      nome: 'Contribuição sobre Bens e Serviços',
      esfera: Esfera.FEDERAL,
    },
    {
      aliquota: '0.009000',
      periodicidade: Periodicidade.MENSAL,
      vigenciaInicio: VIGENCIA.CBS_IBS_INICIO,
      vigenciaFim: VIGENCIA.CBS_IBS_FIM,
    },
  );
  await seedTributoFixo(
    {
      codigo: 'IBS',
      nome: 'Imposto sobre Bens e Serviços',
      esfera: Esfera.ESTADUAL,
    },
    {
      aliquota: '0.001000',
      periodicidade: Periodicidade.MENSAL,
      vigenciaInicio: VIGENCIA.CBS_IBS_INICIO,
      vigenciaFim: VIGENCIA.CBS_IBS_FIM,
    },
  );

  // Profissões (também necessárias para o ISS)
  await seedProfissoes();

  // Municipal
  await seedIssFortaleza();
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
