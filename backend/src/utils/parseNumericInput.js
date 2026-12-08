function parseNumericInput(value) {
  // Evita que valores vazios ou de tipos inesperados sejam aceitos como zero.
  if (typeof value !== "number" && (typeof value !== "string" || !value.trim())) {
    return Number.NaN;
  }

  // Retorna NaN para conversões inválidas, permitindo que a validação da rota as rejeite.
  return Number(value);
}

module.exports = { parseNumericInput };