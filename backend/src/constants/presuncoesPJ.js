const { TipoAliquota, Regime, Atividade } = require('./aspectosTributos');

// IRPJ: apenas presunções (a alíquota e o adicional ficam em FaixaTributo).
const IRPJ_PRESUNCOES = [
  {
    tipo: TipoAliquota.PRESUNCAO,
    regime: Regime.LUCRO_PRESUMIDO,
    atividade: Atividade.SERVICOS,
    base: 'RECEITA_BRUTA',
    aliquota: '0.320000',
    descricao:
      'Presunção do IRPJ para serviços em geral (Lei 9.249/1995, art. 15)',
  },
  {
    tipo: TipoAliquota.PRESUNCAO,
    regime: Regime.LUCRO_PRESUMIDO,
    atividade: Atividade.HOSPITALAR,
    base: 'RECEITA_BRUTA',
    aliquota: '0.080000',
    descricao:
      'Presunção do IRPJ para serviços hospitalares (exige requisitos legais)',
  },
  {
    tipo: TipoAliquota.PRESUNCAO,
    regime: Regime.LUCRO_PRESUMIDO,
    atividade: Atividade.COMERCIO_INDUSTRIA,
    base: 'RECEITA_BRUTA',
    aliquota: '0.080000',
    descricao: 'Presunção do IRPJ para comércio e indústria',
  },
];

module.exports = { IRPJ_PRESUNCOES };
