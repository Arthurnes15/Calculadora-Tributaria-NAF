// Datas de início de vigência (ajuste conforme a competência que quiser cobrir).
const VIGENCIA = Object.freeze({
  IRPF: new Date('2025-05-01'), // tabela progressiva mensal em vigor desde 05/2025
  SIMPLES: new Date('2018-01-01'), // LC 155/2016
  IRPJ: new Date('1996-01-01'), // Lei 9.249/1995
  CSLL: new Date('2026-01-01'),
  INSS: new Date('2026-01-01'),
  CBS_IBS_INICIO: new Date('2026-01-01'),
  CBS_IBS_FIM: new Date('2026-12-31'), // alíquotas de teste de 2026
  ISS: new Date('2010-01-01'),
});

module.exports = { VIGENCIA };
