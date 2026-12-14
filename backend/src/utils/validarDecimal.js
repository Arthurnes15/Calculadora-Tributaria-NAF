function validarDecimal(decimal) {
  return decimal === null || decimal === undefined ? null : Number(decimal);
}

module.exports = { validarDecimal };
