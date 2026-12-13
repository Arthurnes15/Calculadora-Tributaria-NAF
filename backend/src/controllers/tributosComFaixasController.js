const prisma = require('../config/prisma');

const faixasTributosController = {
  read: async (_, res, next) => {
    try {
      const tributosComFaixas = await prisma.faixaTributo.findMany({
        select: {
          tributo: { select: { codigo: true, nome: true, esfera: true } },
          limiteInferior: true,
          limiteSuperior: true,
          aliquota: true,
          parcelaDeduzir: true,
          vigenciaInicio: true,
          vigenciaFim: true,
        },
      });

      return res.status(200).json(tributosComFaixas);
    } catch (error) {
      console.error('Erro ao consultar tributos com faixas: ', error);
      // Deixa o middleware central responder a falhas inesperadas na consulta.
      return next(error);
    }
  },
};

module.exports = faixasTributosController;
