const prisma = require('../config/prisma');

const tributosFixosController = {
  read: async (_, res, next) => {
    try {
      const valoresTributariosFixos = await prisma.valorFixoTributo.findMany({
        select: {
          tributo: { select: { codigo: true, nome: true, esfera: true } },
          aliquota: true,
          vigenciaInicio: true,
          vigenciaFim: true,
        },
      });

      return res.status(200).json(valoresTributariosFixos);
    } catch (error) {
      console.error('Erro ao consultar tributos fixos: ', error);
      // Deixa o middleware central responder a falhas inesperadas na consulta.
      return next(error);
    }
  },
};

module.exports = tributosFixosController;
