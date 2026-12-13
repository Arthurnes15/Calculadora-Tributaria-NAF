const prisma = require('../config/prisma');

const profissoesController = {
  read: async (_, res, next) => {
    try {
      const profissoes = await prisma.profissao.findMany({
        select: { nome: true, usaFatorR: true },
      });
      return res.status(200).json(profissoes);
    } catch (error) {
      console.error('Erro ao consultar profissões: ', error);
      // Deixa o middleware central responder a falhas inesperadas na consulta.
      return next(error);
    }
  },
};

module.exports = profissoesController;
