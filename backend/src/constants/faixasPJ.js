// ---------------------------------------------------------------------------
// Tabelas com faixas: [limiteInferior, limiteSuperior, aliquota (fração), parcelaDeduzir]
// ---------------------------------------------------------------------------

// IRPJ: 15% + adicional de 10% sobre o que exceder R$ 20.000/mês (R$ 60.000/trimestre).
// Equivale a 25% - R$ 2.000 acima de R$ 20.000. A base é o LUCRO PRESUMIDO
// (receita x percentual de presunção, ver PRESUNCOES_IRPJ), não a receita.
const IRPJ_FAIXAS_MENSAL = [
  ['0.00', '20000.00', '0.150000', '0.00'],
  ['20000.00', null, '0.250000', '2000.00'],
];

module.exports = { IRPJ_FAIXAS_MENSAL };
