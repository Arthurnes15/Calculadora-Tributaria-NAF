const prisma = require('../config/prisma');

const tributosVariaveisController = {
  read: async (_, res, next) => {
    try {
      const valoresTributariosVariaveis = await prisma.aliquotaTributo.findMany(
        {
          select: {
            tributo: { select: { codigo: true, nome: true, esfera: true } },
            tipo: true,
            aliquota: true,
            regime: true,
            atividade: true,
            base: true,
            vigenciaInicio: true,
            vigenciaFim: true,
            descricao: true,
          },
        },
      );

      return res.status(200).json(valoresTributariosVariaveis);
    } catch (error) {
      console.error('Erro ao consultar alíquotas tributos: ', error);
      // Deixa o middleware central responder a falhas inesperadas na consulta.
      return next(error);
    }
  },
};

module.exports = tributosVariaveisController;
