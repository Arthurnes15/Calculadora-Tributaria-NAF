// ---------------------------------------------------------------------------
// Tabelas com faixas: [limiteInferior, limiteSuperior, aliquota (fração), parcelaDeduzir]
// ---------------------------------------------------------------------------

// IRPF mensal (tabela progressiva). O redutor da Lei 15.270/2025 e o desconto
// simplificado NÃO são faixas: ficam nas funções de cálculo / parâmetros.
const IRPF_FAIXAS = [
  ['0.00', '2428.80', '0.000000', '0.00'],
  ['2428.80', '2826.65', '0.075000', '182.16'],
  ['2826.65', '3751.05', '0.150000', '394.16'],
  ['3751.05', '4664.68', '0.225000', '675.49'],
  ['4664.68', null, '0.275000', '908.73'],
];

module.exports = { IRPF_FAIXAS };
