const { SALARIO_MINIMO_2026 } = require('./salarioVigente');

const TETO_INSS_2026 = '8475.55';

// INSS: base travada entre [salário mínimo, teto] (normal) ou fixa no mínimo.
const INSS_NORMAL = [[SALARIO_MINIMO_2026, TETO_INSS_2026, '0.200000', '0.00']];
const INSS_PRO_LABORE = [
  [SALARIO_MINIMO_2026, TETO_INSS_2026, '0.110000', '0.00'],
];
const INSS_SIMPLIFICADO = [
  [SALARIO_MINIMO_2026, SALARIO_MINIMO_2026, '0.110000', '0.00'],
];
const INSS_BAIXA_RENDA_MEI = [
  [SALARIO_MINIMO_2026, SALARIO_MINIMO_2026, '0.050000', '0.00'],
];

module.exports = {
  INSS_NORMAL,
  INSS_SIMPLIFICADO,
  INSS_BAIXA_RENDA_MEI,
  INSS_PRO_LABORE,
};
