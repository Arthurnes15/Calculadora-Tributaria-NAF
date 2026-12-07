// ISS(Imposto Sobre Serviços de Qualquer Natureza) varia por município e cada município aplica sua alíquota às profissões
// Consultar tabela de alíquotas para o município de Fortaleza/CE: https://www.sefin.fortaleza.ce.gov.br/Canal/16/Generico/18/Ler
const ISS_FORTALEZA = [
  { profissao: 'Psicólogo', aliquota: '0.030000' },
  { profissao: 'Arquiteto', aliquota: '0.050000' },
  { profissao: 'Advogado', aliquota: '0.050000' },
  { profissao: 'Médico', aliquota: '0.030000' },
  { profissao: 'Dentista', aliquota: '0.030000' },
];

module.exports = { ISS_FORTALEZA };
