const { SALARIO_MINIMO_2026 } = require('../constants/salarioVigente');
const {
  arredondarValorMonetario,
} = require('../utils/arredondarValorMonetario');
const { validarDecimal } = require('../utils/validarDecimal');

const TETO_INSS_2026 = 8475.55;
const DEDUCAO_SIMPLIFICADA_MENSAL = 607.2;
const REDUTOR_IRPF = Object.freeze({
  limiteIntegral: 5000,
  limiteFinal: 7350,
  valorMaximo: 312.89,
  constante: 978.62,
  fator: 0.133145,
});

function buscarFaixa(faixas, base) {
  return faixas.find((faixa, index) => {
    const limiteInferior = validarDecimal(faixa.limiteInferior) || 0;
    const limiteSuperior = validarDecimal(faixa.limiteSuperior);
    return (
      (base > limiteInferior || (index === 0 && base === limiteInferior)) &&
      (limiteSuperior === null || base <= limiteSuperior)
    );
  });
}

function calcularIRPF(rendaMensal, custosMensais, faixas) {
  const deducaoUtilizada = Math.min(
    rendaMensal,
    Math.max(custosMensais, DEDUCAO_SIMPLIFICADA_MENSAL),
  );
  const base = Math.max(0, rendaMensal - deducaoUtilizada);
  const faixa = buscarFaixa(faixas, base);

  if (!faixa) {
    throw new Error(`Nenhuma faixa de IRPF encontrada para a base ${base}.`);
  }

  const impostoAntesRedutor = Math.max(
    0,
    base * validarDecimal(faixa.aliquota) -
    validarDecimal(faixa.parcelaDeduzir),
  );
  const redutorAplicavel =
    rendaMensal <= REDUTOR_IRPF.limiteIntegral
      ? REDUTOR_IRPF.valorMaximo
      : rendaMensal <= REDUTOR_IRPF.limiteFinal
        ? REDUTOR_IRPF.constante - REDUTOR_IRPF.fator * rendaMensal
        : 0;
  const redutor = Math.min(impostoAntesRedutor, Math.max(0, redutorAplicavel));
  const imposto = arredondarValorMonetario(
    Math.max(0, impostoAntesRedutor - redutor),
  );

  return {
    rendaMensal,
    custosMensais,
    deducaoUtilizada: arredondarValorMonetario(deducaoUtilizada),
    base: arredondarValorMonetario(base),
    faixa: `${(validarDecimal(faixa.aliquota) * 100).toLocaleString('pt-BR')}%`,
    aliquota: validarDecimal(faixa.aliquota),
    parcelaDeduzir: validarDecimal(faixa.parcelaDeduzir),
    impostoAntesRedutor: arredondarValorMonetario(impostoAntesRedutor),
    redutorLei15270: arredondarValorMonetario(redutor),
    imposto,
  };
}

function calcularSimples(rendaMensal, receita12, folha12, profissao, faixas) {
  let anexo;
  if (profissao.usaFatorR) {
    anexo = folha12 / receita12 >= 0.28 ? 'III' : 'V';
  } else {
    anexo =
      profissao.nome.toLocaleLowerCase('pt-BR') === 'advogado' ? 'IV' : 'III';
  }

  const faixa = buscarFaixa(faixas[anexo], receita12);
  if (!faixa) {
    throw new Error(
      `Nenhuma faixa do Anexo ${anexo} encontrada para a receita de 12 meses ${receita12}.`,
    );
  }

  const aliquotaNominal = validarDecimal(faixa.aliquota);
  const parcelaDeduzir = validarDecimal(faixa.parcelaDeduzir);
  const aliquotaEfetiva = Math.max(
    0,
    (receita12 * aliquotaNominal - parcelaDeduzir) / receita12,
  );
  const das = arredondarValorMonetario(rendaMensal * aliquotaEfetiva);

  return {
    anexo,
    receita12,
    folha12,
    fatorR: profissao.usaFatorR ? folha12 / receita12 : null,
    aliquotaNominal,
    parcelaDeduzir,
    aliquotaEfetiva,
    das,
  };
}

function calcularComparativo({
  rendaMensal,
  custosMensais,
  folha12,
  receita12,
  proLabore,
  profissao,
  faixasPF,
  faixasPJ,
  aliquotaCBS,
  aliquotaIBS,
}) {
  const pf = calcularIRPF(rendaMensal, custosMensais, faixasPF);
  const simples = calcularSimples(
    rendaMensal,
    receita12,
    folha12,
    profissao,
    faixasPJ,
  );

  const salarioMinimo = Number(SALARIO_MINIMO_2026);
  const baseINSS = Math.min(
    TETO_INSS_2026,
    Math.max(
      salarioMinimo,
      proLabore === null
        ? Math.max(salarioMinimo, rendaMensal * 0.28)
        : proLabore,
    ),
  );
  const inss = arredondarValorMonetario(baseINSS * 0.11);
  const cbs = arredondarValorMonetario(rendaMensal * aliquotaCBS);
  const ibs = arredondarValorMonetario(rendaMensal * aliquotaIBS);
  const impostoPJ = arredondarValorMonetario(simples.das + inss + cbs + ibs);
  const economiaMensal = arredondarValorMonetario(
    Math.abs(impostoPJ - pf.imposto),
  );
  const melhorOpcao = impostoPJ < pf.imposto ? 'PJ' : 'PF';

  return {
    pf,
    pj: {
      anexo: simples.anexo,
      fatorR: simples.fatorR,
      receita12,
      folha12,
      aliquotaNominal: simples.aliquotaNominal,
      parcelaDeduzir: simples.parcelaDeduzir,
      aliquotaEfetiva: simples.aliquotaEfetiva,
      simplesNacional: simples.das,
      proLabore:
        proLabore === null ? null : arredondarValorMonetario(proLabore),
      baseINSS: arredondarValorMonetario(baseINSS),
      aliquotaINSS: 0.11,
      inss,
      transicaoCBS: {
        aliquota: aliquotaCBS,
        valor: cbs,
      },
      transicaoIBS: {
        aliquota: aliquotaIBS,
        valor: ibs,
      },
      total: impostoPJ,
    },
    impostoPF: pf.imposto,
    impostoPJ,
    melhorOpcao,
    economiaMensal,
  };
}

module.exports = { calcularComparativo };
