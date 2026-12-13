const prisma = require('../config/prisma');

const aliquotasISSController = {
  read: async (_, res, next) => {
    try {
      const aliquotasISS = await prisma.issAliquota.findMany({
        select: {
          municipio: { select: { nome: true } },
          profissao: { select: { nome: true } },
          aliquota: true,
          valorFixoAnual: true,
          vigenciaInicio: true,
          vigenciaFim: true,
        },
      });

      return res.status(200).json(aliquotasISS);
    } catch (error) {
      console.error('Erro ao consultar alíquotas do ISS: ', error);
      // Deixa o middleware central responder a falhas inesperadas na consulta.
      return next(error);
    }
  },
};

module.exports = aliquotasISSController;
