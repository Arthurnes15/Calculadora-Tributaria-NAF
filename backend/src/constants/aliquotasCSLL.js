const { TipoAliquota, Regime, Atividade } = require('./aspectosTributos');

// ---------------------------------------------------------------------------
// AliquotaTributo: { tipo, regime, atividade, base, descricao, aliquota }
// ---------------------------------------------------------------------------

// CSLL: alíquota geral (PJ não financeira) + presunções do Lucro Presumido.
const CSLL_ALIQUOTAS = [
  {
    tipo: TipoAliquota.ALIQUOTA,
    regime: Regime.GERAL,
    atividade: Atividade.GERAL,
    base: 'BASE_CSLL',
    aliquota: '0.090000',
    descricao:
      'Alíquota geral da CSLL (Lei 7.689/1988, art. 3º); setor financeiro tem alíquotas próprias',
  },
  {
    tipo: TipoAliquota.PRESUNCAO,
    regime: Regime.LUCRO_PRESUMIDO,
    atividade: Atividade.SERVICOS,
    base: 'RECEITA_BRUTA',
    aliquota: '0.320000',
    descricao:
      'Presunção da CSLL para serviços em geral (Lei 9.249/1995, art. 20)',
  },
  {
    tipo: TipoAliquota.PRESUNCAO,
    regime: Regime.LUCRO_PRESUMIDO,
    atividade: Atividade.HOSPITALAR,
    base: 'RECEITA_BRUTA',
    aliquota: '0.120000',
    descricao:
      'Presunção da CSLL para serviços hospitalares (exige requisitos legais)',
  },
  {
    tipo: TipoAliquota.PRESUNCAO,
    regime: Regime.LUCRO_PRESUMIDO,
    atividade: Atividade.COMERCIO_INDUSTRIA,
    base: 'RECEITA_BRUTA',
    aliquota: '0.120000',
    descricao: 'Presunção da CSLL para comércio e indústria',
  },
];

module.exports = { CSLL_ALIQUOTAS };
