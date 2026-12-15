const prisma = require('../config/prisma');
const { parseNumericInput } = require('../utils/parseNumericInput');
const { calcularComparativo } = require('../services/simulacaoService');
const { valorPresente } = require('../utils/valorPresente');
const { normalizarString } = require('../utils/normalizarString');

const DATA_REFERENCIA = new Date('2026-01-01T00:00:00.000Z');

function faixasAtivas(faixas) {
  return faixas.map((faixa) => ({
    limiteInferior: Number(faixa.limiteInferior),
    limiteSuperior:
      faixa.limiteSuperior === null ? null : Number(faixa.limiteSuperior),
    aliquota: Number(faixa.aliquota),
    parcelaDeduzir: Number(faixa.parcelaDeduzir),
  }));
}

function erroValidacao(res, error) {
  return res.status(400).json({ error });
}

const simulacaoSelect = {
  id: true,
  profissaoId: true,
  faturamento: true,
  custos: true,
  folha12: true,
  receita12: true,
  proLabore: true,
  impostoPF: true,
  impostoPJ: true,
  melhorOpcao: true,
  economiaMensal: true,
  createdAt: true,
  profissao: {
    select: {
      id: true,
      nome: true,
      usaFatorR: true,
    },
  },
};

const simulacaoController = {
  create: async (req, res, next) => {
    try {
      const nomeProfissao = req.body.profissao ?? req.body.tipoProfissao;
      const rendaEntrada = req.body.rendaMensal ?? req.body.faturamento;
      const custosEntrada = req.body.custosMensais ?? req.body.custos ?? 0;
      const folha12Entrada = req.body.folha12;
      const folhaMensalEntrada = req.body.folhaPagamento;
      const proLaboreEntrada = req.body.proLabore;
      const receita12Entrada = req.body.receita12;

      if (typeof nomeProfissao !== 'string' || !nomeProfissao.trim()) {
        return erroValidacao(res, 'Profissão é obrigatória.');
      }

      if (!valorPresente(rendaEntrada)) {
        return erroValidacao(res, 'Renda mensal é obrigatória.');
      }

      const rendaMensal = parseNumericInput(rendaEntrada);
      const custosMensais = parseNumericInput(custosEntrada);
      if (!Number.isFinite(rendaMensal) || rendaMensal <= 0) {
        return erroValidacao(
          res,
          'A renda mensal deve ser um valor maior que zero.',
        );
      }
      if (!Number.isFinite(rendaMensal) || rendaMensal > 15000) {
        return erroValidacao(
          res,
          'A renda mensal nao deve ser maior que R$ 15.000,00',
        );
      }
      if (!Number.isFinite(custosMensais) || custosMensais < 0) {
        return erroValidacao(
          res,
          'Os custos mensais devem ser um valor não negativo.',
        );
      }

      if (valorPresente(folha12Entrada) && valorPresente(folhaMensalEntrada)) {
        return erroValidacao(
          res,
          'Informe folha12 (total acumulado) ou folhaPagamento (valor mensal), não ambos.',
        );
      }

      const profissoesEncontradas = await prisma.profissao.findMany({
        select: { id: true, nome: true, usaFatorR: true },
      });
      const profissao = profissoesEncontradas.find(
        (item) =>
          normalizarString(item.nome) === normalizarString(nomeProfissao),
      );
      if (!profissao) {
        return res.status(404).json({ error: 'Profissão não cadastrada.' });
      }

      const exigeFatorR = profissao.usaFatorR;
      let folha12 = 0;
      let receita12 = rendaMensal * 12;

      if (valorPresente(receita12Entrada)) {
        receita12 = parseNumericInput(receita12Entrada);
      }

      if (valorPresente(folha12Entrada)) {
        folha12 = parseNumericInput(folha12Entrada);
      } else if (
        valorPresente(folhaMensalEntrada) ||
        valorPresente(proLaboreEntrada)
      ) {
        const folhaMensal = valorPresente(folhaMensalEntrada)
          ? parseNumericInput(folhaMensalEntrada)
          : 0;
        const proLaboreInformado = valorPresente(proLaboreEntrada)
          ? parseNumericInput(proLaboreEntrada)
          : 0;
        if (
          !Number.isFinite(folhaMensal) ||
          folhaMensal < 0 ||
          !Number.isFinite(proLaboreInformado) ||
          proLaboreInformado < 0
        ) {
          return erroValidacao(
            res,
            'Folha de pagamento e pró-labore devem ser valores não negativos.',
          );
        }
        folha12 = (folhaMensal + proLaboreInformado) * 12;
      }

      if (
        exigeFatorR &&
        !valorPresente(folha12Entrada) &&
        !valorPresente(folhaMensalEntrada) &&
        !valorPresente(proLaboreEntrada)
      ) {
        return erroValidacao(
          res,
          'Informe a folha de pagamento dos últimos 12 meses (incluindo pró-labore) para calcular o Fator R.',
        );
      }

      if (
        !Number.isFinite(receita12) ||
        receita12 <= 0 ||
        receita12 > 4800000
      ) {
        return erroValidacao(
          res,
          'A receita bruta dos últimos 12 meses deve ser maior que zero e não pode ultrapassar R$ 4.800.000,00.',
        );
      }
      if (!Number.isFinite(folha12) || folha12 < 0) {
        return erroValidacao(
          res,
          'A folha de pagamento dos últimos 12 meses deve ser um valor não negativo.',
        );
      }
      if (exigeFatorR && !valorPresente(receita12Entrada)) {
        return erroValidacao(
          res,
          'Informe a receita bruta dos últimos 12 meses para calcular o Fator R.',
        );
      }

      let proLabore = null;
      if (valorPresente(proLaboreEntrada)) {
        proLabore = parseNumericInput(proLaboreEntrada);
        if (!Number.isFinite(proLabore) || proLabore < 0) {
          return erroValidacao(
            res,
            'O pró-labore deve ser um valor mensal não negativo.',
          );
        }
      }

      const codigosPJ =
        profissao.nome.toLocaleLowerCase('pt-BR') === 'advogado'
          ? ['DAS_ANEXO_IV']
          : profissao.usaFatorR
            ? ['DAS_ANEXO_III', 'DAS_ANEXO_V']
            : ['DAS_ANEXO_III'];
      const dataVigencia = {
        vigenciaInicio: { lte: DATA_REFERENCIA },
        OR: [{ vigenciaFim: null }, { vigenciaFim: { gte: DATA_REFERENCIA } }],
      };

      const codigos = ['IRPF', ...codigosPJ, 'CBS', 'IBS'];
      const tributos = await prisma.tributo.findMany({
        where: { codigo: { in: codigos } },
        include: {
          faixas: { where: dataVigencia, orderBy: { limiteInferior: 'asc' } },
          valoresFixos: { where: dataVigencia },
        },
      });
      const tributosPorCodigo = new Map(
        tributos.map((tributo) => [tributo.codigo, tributo]),
      );
      const tributoNecessario = (codigo) => {
        const tributo = tributosPorCodigo.get(codigo);
        if (!tributo) {
          throw new Error(
            `Parâmetro tributário "${codigo}" não encontrado no banco.`,
          );
        }
        return tributo;
      };

      const faixaIRPF = faixasAtivas(tributoNecessario('IRPF').faixas);
      const faixasPJ = {};
      for (const anexo of ['III', 'IV', 'V']) {
        const codigo = `DAS_ANEXO_${anexo}`;
        if (codigosPJ.includes(codigo)) {
          faixasPJ[anexo] = faixasAtivas(tributoNecessario(codigo).faixas);
        }
      }

      const obterAliquota = (codigo) => {
        const valor = tributoNecessario(codigo).valoresFixos[0];
        if (!valor) {
          throw new Error(
            `Alíquota vigente de ${codigo} não encontrada no banco.`,
          );
        }
        return Number(valor.aliquota);
      };

      const resultado = calcularComparativo({
        rendaMensal,
        custosMensais,
        folha12,
        receita12,
        proLabore,
        profissao,
        faixasPF: faixaIRPF,
        faixasPJ,
        aliquotaCBS: obterAliquota('CBS'),
        aliquotaIBS: obterAliquota('IBS'),
      });

      const memoriaCalculo = {
        anoReferencia: 2026,
        baseLegal: [
          'Lei nº 15.270/2025 (redutor mensal do IRPF)',
          'Lei Complementar nº 214/2025 (alíquotas de transição CBS/IBS)',
        ],
        entradas: {
          profissao: profissao.nome,
          rendaMensal,
          custosMensais,
          folha12,
          receita12,
          proLabore,
        },
        ...resultado,
      };
      const simulacao = await prisma.simulacao.create({
        data: {
          userId: req.userId,
          profissaoId: profissao.id,
          faturamento: rendaMensal,
          custos: custosMensais,
          folha12,
          receita12,
          proLabore,
          impostoPF: resultado.impostoPF,
          impostoPJ: resultado.impostoPJ,
          melhorOpcao: resultado.melhorOpcao,
          economiaMensal: resultado.economiaMensal,
          memoriaCalculo,
        },
      });

      return res.status(201).json({
        simulacao,
        comparativo: resultado,
        memoriaCalculo,
      });
    } catch (error) {
      console.error('Erro ao processar simulação:', error);
      return next(error);
    }
  },

  list: async (req, res, next) => {
    try {
      const simulacoes = await prisma.simulacao.findMany({
        where: { userId: req.userId },
        orderBy: { createdAt: 'desc' },
        select: simulacaoSelect,
      });

      return res.status(200).json(simulacoes);
    } catch (error) {
      console.error('Erro ao listar simulações:', error);
      return next(error);
    }
  },

  getById: async (req, res, next) => {
    try {
      const simulacao = await prisma.simulacao.findFirst({
        where: { id: req.params.id, userId: req.userId },
        select: { ...simulacaoSelect, memoriaCalculo: true },
      });

      if (!simulacao) {
        return res.status(404).json({ error: 'Simulação não encontrada.' });
      }

      return res.status(200).json(simulacao);
    } catch (error) {
      console.error('Erro ao buscar simulação:', error);
      return next(error);
    }
  },

  remove: async (req, res, next) => {
    try {
      const resultado = await prisma.simulacao.deleteMany({
        where: { id: req.params.id, userId: req.userId },
      });

      if (resultado.count === 0) {
        return res.status(404).json({ error: 'Simulação não encontrada.' });
      }

      return res.status(204).end();
    } catch (error) {
      console.error('Erro ao excluir simulação:', error);
      return next(error);
    }
  },
};

module.exports = simulacaoController;
