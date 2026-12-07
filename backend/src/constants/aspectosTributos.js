const Esfera = Object.freeze({
  FEDERAL: 'FEDERAL',
  ESTADUAL: 'ESTADUAL',
  MUNICIPAL: 'MUNICIPAL',
});

const Regime = Object.freeze({
  GERAL: 'GERAL',
  SIMPLES_NACIONAL: 'SIMPLES_NACIONAL',
  LUCRO_PRESUMIDO: 'LUCRO_PRESUMIDO',
  LUCRO_REAL: 'LUCRO_REAL',
  PESSOA_FISICA: 'PESSOA_FISICA',
});

const Atividade = Object.freeze({
  GERAL: 'GERAL',
  SERVICOS: 'SERVICOS',
  HOSPITALAR: 'HOSPITALAR',
  COMERCIO_INDUSTRIA: 'COMERCIO_INDUSTRIA',
});

const Periodicidade = Object.freeze({ MENSAL: 'MENSAL', ANUAL: 'ANUAL' });

const TipoAliquota = Object.freeze({
  ALIQUOTA: 'ALIQUOTA',
  ADICIONAL: 'ADICIONAL',
  PRESUNCAO: 'PRESUNCAO',
});

module.exports = { Esfera, Regime, Atividade, Periodicidade, TipoAliquota };
