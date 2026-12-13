const prisma = require('../config/prisma');

const tributosController = {
  read: async (_, res, next) => {
    try {
      const tributos = await prisma.tributo.findMany({
        omit: {
          id: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      return res.status(200).json(tributos);
    } catch (error) {
      console.error('Erro ao consultar tributos: ', error);
      // Deixa o middleware central responder a falhas inesperadas na consulta.
      return next(error);
    }
  },
};

module.exports = tributosController;
