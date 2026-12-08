const prisma = require('../config/prisma');
const { parseNumericInput } = require('../utils/parseNumericInput');
// ADICIONADO: tabelas do Simples Nacional [RBT12 até, alíquota nominal, parcela a deduzir]
const ANEXO_III = [
  [180000, 0.06, 0],
  [360000, 0.112, 9360],
  [720000, 0.135, 17640],
  [1800000, 0.16, 35640],
  [3600000, 0.21, 125640],
  [4800000, 0.33, 648000],
];
const ANEXO_V = [
  [180000, 0.155, 0],
  [360000, 0.18, 4500],
  [720000, 0.195, 9900],
  [1800000, 0.205, 17100],
  [3600000, 0.23, 62100],
  [4800000, 0.305, 540000],
];

const calculoController = {
  create: async (req, res, next) => {
    try {
      // Evita erro de desestruturação quando a requisição não tem corpo.
      const { tipoProfissao, faturamento, custos, folha12, receita12 } = req.body || {};
      const userId = req.userId;

      // Garante que a profissão foi enviada como texto não vazio.
      if (typeof tipoProfissao !== "string" || !tipoProfissao.trim()) {
        return res.status(400).json({ error: "Profissão é obrigatória." });
      }

      // Normaliza o nome e aceita somente as profissões atendidas pela calculadora.
      const profissao = tipoProfissao.trim().toLowerCase();
      const profissoesValidas = ["advogado", "medico", "dentista", "psicologo", "arquiteto"];
      if (!profissoesValidas.includes(profissao)) {
        return res.status(400).json({ error: "A profissão informada não é válida." });
      }

      // Confere se a renda foi enviada antes de tentar convertê-la em número.
      if (faturamento === undefined || faturamento === null || faturamento === "") {
        return res.status(400).json({ error: "Faturamento é obrigatório." });
      }

      // A renda mensal precisa ser numérica, positiva e respeitar o limite de R$ 15.000,00.
      const rendaNum = parseNumericInput(faturamento);
      if (!Number.isFinite(rendaNum) || rendaNum <= 0 || rendaNum > 15000) {
        return res.status(400).json({ error: "A renda mensal deve ser maior que zero e não pode ultrapassar R$ 15.000,00." });
      }

      // Custos são opcionais (assumem zero), mas, se informados, devem ser numéricos e não negativos.
      const custosNum = custos === undefined || custos === null || custos === "" ? 0 : parseNumericInput(custos);
      if (!Number.isFinite(custosNum) || custosNum < 0) {
        return res.status(400).json({ error: "Os custos devem ser um valor numérico não negativo." });
      }

      // --- REGRA DE NEGÓCIO DA PESSOA FÍSICA (IRPF 2026) ---
      const basePF = rendaNum - custosNum;
      let impostoPF = 0;
      let faixaPF = "Isento";

      if (basePF <= 2428.8) {
        faixaPF = "Isento";
      } else if (basePF <= 2826.65) {
        impostoPF = basePF * 0.075 - 182.16;
        faixaPF = "7,5%";
      } else if (basePF <= 3751.05) {
        impostoPF = basePF * 0.15 - 394.16;
        faixaPF = "15%";
      } else if (basePF <= 4664.68) {
        impostoPF = basePF * 0.225 - 675.49;
        faixaPF = "22,5%";
      } else {
        impostoPF = basePF * 0.275 - 908.73;
        faixaPF = "27,5%";
      }
      impostoPF = impostoPF <= 0 ? 0 : impostoPF;

      // --- REGRA DE NEGÓCIO DA PESSOA JURÍDICA (Simples Nacional 2026) ---
      let simples = 0;
      if (profissao === "advogado") {
        simples = rendaNum * 0.045; // Anexo IV: 4,5%
      } else if (["medico", "dentista"].includes(profissao)) {
        // Medicina e Odontologia precisam dos dois valores para que o Fator R seja calculado.
        if (folha12 === undefined || folha12 === null || folha12 === "" || receita12 === undefined || receita12 === null || receita12 === "") {
          return res.status(400).json({ error: "Folha de pagamento e receita bruta dos últimos 12 meses são obrigatórias para calcular o Fator R." });
        }

        // ADICIONADO: Fator R = folha de 12 meses ÷ receita bruta de 12 meses
        const folhaNum = parseNumericInput(folha12);
        const receitaNum = parseNumericInput(receita12);
        // Valida os valores acumulados antes de calcular o fator e escolher o anexo.
        if (!Number.isFinite(folhaNum) || folhaNum < 0 || !Number.isFinite(receitaNum) || receitaNum <= 0 || receitaNum > 4800000) {
          return res.status(400).json({ error: "Informe a folha (com pró-labore) e a receita dos últimos 12 meses (receita maior que zero e de até R$ 4.800.000)." });
        }
        const fatorR = folhaNum / receitaNum;
        const tabela = fatorR >= 0.28 ? ANEXO_III : ANEXO_V;
        const [, nominal, deduzir] = tabela.find(([limite]) => receitaNum <= limite);
        simples = rendaNum * ((receitaNum * nominal - deduzir) / receitaNum);
      } else {
        // Psicólogo e Arquiteto - Anexo III (Considerando o Fator R ativo no front)
        simples = rendaNum * 0.06; // 6%
      }

      const salario28 = rendaNum * 0.28;
      const salarioMin = 1621; // Salário mínimo projetado para 2026
      const salarioBase = salario28 < salarioMin ? salarioMin : salario28;
      const inss = salarioBase * 0.11; // 11% obrigatório sobre o pró-labore
      const impostoPJ = simples + inss;

      // --- COMPARAÇÃO DE VANTAGEM TRIBUTÁRIA ---
      const economiaMensal = Math.abs(impostoPJ - impostoPF);
      const melhorOpcao = impostoPJ < impostoPF ? "Pessoa Jurídica (PJ)" : "Pessoa Física (PF)";

      const novoCalculo = await prisma.calculo.create({
        data: {
          userId,
          tipoProfissao,
          faturamento: rendaNum,
          custos: custosNum,
          impostoPF,
          impostoPJ,
          melhorOpcao,
          economiaMensal
        }
      });

      return res.status(201).json({
        message: "Cálculo simulado e salvo com sucesso!",
        calculo: novoCalculo
      });

    } catch (error) {
      console.error("Erro ao processar cálculo:", error);
      // Deixa o middleware central da API responder a falhas inesperadas.
      return next(error);
    }
  },

  history: async (req, res, next) => {
    try {
      const userId = req.userId;

      const historico = await prisma.calculo.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' }
      });

      return res.status(200).json(historico);
    } catch (error) {
      console.error("Erro ao buscar histórico:", error);
      // Mantém o tratamento de erros inesperados centralizado.
      return next(error);
    }
  }
};


module.exports = calculoController;
