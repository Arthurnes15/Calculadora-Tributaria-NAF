import { useState, useEffect, useRef } from "react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { useNavigate } from "react-router-dom";
import api from "../services/api";

function CalculoPF() {
  const [renda, setRenda] = useState("");
  const [custos, setCustos] = useState("");
  const [resultado, setResultado] = useState(null);
  const [erroCalculo, setErroCalculo] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [errors, setErrors] = useState({});
  const [isVisible, setIsVisible] = useState(false);

  const [mostrarEmail, setMostrarEmail] = useState(false);
  const [email, setEmail] = useState("");
  const [mensagemEnvio, setMensagemEnvio] = useState("");
  const [showTooltipRenda, setShowTooltipRenda] = useState(false);
  const [showTooltipCustos, setShowTooltipCustos] = useState(false);
  const [profissao, setProfissao] = useState("psicologo");
  const [folha12, setFolha12] = useState("");
  const [receita12, setReceita12] = useState("");
  const profissoesFatorR = ["medico", "dentista"];
  /*
    As variáveis abaixo (inputRendaMensalRef, inputCustosRef, inputFolhaMensalRef, inputEmailRef), são usadas no alerta das mensagens de erro pelos leitores de tela. O hook useRef pode ser usado particularmente para manipular a DOM. Nesse contexto de acessiblidade, os leitores de tela só conseguem ler as mensagens de erro se os inputs (com erros) estiverem com o atributo focus ativo, portanto, na ocorrência de algum erro, através das variáveis abaixo o atributo focus é ativado nos respectivos inputs.

    Para mais detalhes do hook useRef, consulte sua documentação no link abaixo:
    https://react.dev/reference/react/useRef
  */
  const inputRendaMensalRef = useRef(null);
  const inputCustosRef = useRef(null);
  const inputFolhaRef = useRef(null);
  const inputReceitaRef = useRef(null);
  const inputEmailRef = useRef(null);

  const token = localStorage.getItem("token");
  const navigate = useNavigate();

  useEffect(() => {
    if (!token) {
      navigate("/");
    }
  }, [token, navigate]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(true);
    }, 100);
    return () => clearTimeout(timer);
  }, []);

  const rendaNum = Number(renda);
  const custosNum = custos === "" ? 0 : Number(custos);
  const folhaNum = folha12 === "" ? Number.NaN : Number(folha12);
  const receitaNum = receita12 === "" ? Number.NaN : Number(receita12);

  const validateForm = () => {
    const newErrors = {};

    if (!Number.isFinite(rendaNum) || rendaNum <= 0) {
      inputRendaMensalRef.current.focus();
      newErrors.renda = "Informe uma renda mensal válida maior que zero.";
    }

    if (!Number.isFinite(custosNum) || custosNum < 0) {
      inputCustosRef.current.focus();
      newErrors.custos = "Informe custos mensais válidos e não negativos.";
    }

    if (profissoesFatorR.includes(profissao)) {
      if (!Number.isFinite(folhaNum) || folhaNum < 0) {
        inputFolhaRef.current.focus();
        newErrors.folha12 =
          "Informe a folha acumulada dos últimos 12 meses, incluindo pró-labore.";
      }
      if (!Number.isFinite(receitaNum) || receitaNum <= 0) {
        inputReceitaRef.current.focus();
        newErrors.receita12 =
          "Informe uma receita bruta válida dos últimos 12 meses.";
      }
    }

    return newErrors;
  };

  const calcularIRPF = async () => {
    const formErrors = validateForm();

    if (Object.keys(formErrors).length > 0) {
      setErrors(formErrors);
      return;
    }

    setErrors({});
    setErroCalculo("");
    setResultado(null);
    setCarregando(true);

    try {
      const response = await api.post("/simulacoes", {
        profissao,
        rendaMensal: rendaNum,
        custosMensais: custosNum,
        ...(profissoesFatorR.includes(profissao) && {
          folha12: folhaNum,
          receita12: receitaNum,
        }),
      });
      setResultado(response.data.comparativo.pf);

      setMostrarEmail(false);
      setMensagemEnvio("");
    } catch (error) {
      console.error("Erro ao salvar cálculo PF:", error);
      setErroCalculo(
        error.response?.data?.error || "Erro ao processar cálculo no servidor.",
      );
    } finally {
      setCarregando(false);
    }
  };

  const enviarEmail = () => {
    const newErros = {};
    if (!email) {
      inputEmailRef.current.focus();
      newErros.email = "Por favor, preencha o campo de email";
      setErrors(newErros);
      return;
    } else if (!email.includes("@") || !email.includes(".")) {
      inputEmailRef.current.focus();
      newErros.email = "Por favor, insira um e-mail válido.";
      setErrors(newErros);
      return;
    }

    setMensagemEnvio(
      `Resultados simulados e enviados para ${email} com sucesso!`,
    );
    setErrors({});
    setEmail("");
  };

  return (
    <div className="flex flex-col min-h-screen bg-naf-light">
      <Navbar />
      <main className="grow flex flex-col items-center justify-center p-6">
        <div
          className={`w-full max-w-md bg-white rounded-3xl shadow-xl p-8 border border-naf-gray/20 transition-all duration-[700ms] ease-out delay-[100ms] ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-10"}`}
        >
          <h2
            className={`text-2xl font-bold text-center mb-6 text-naf-blue transition-all duration-[700ms] ease-out delay-[300ms] ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-5"}`}
          >
            Cálculo IR Pessoa Física
          </h2>

          <div className="space-y-4">
            <div
              className={`transition-all duration-[700ms] ease-out delay-[500ms] ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-5"}`}
            >
              <label
                htmlFor="profissao"
                className="block mb-1 text-sm font-medium text-naf-blue"
              >
                Profissão
              </label>
              <select
                id="profissao"
                value={profissao}
                onChange={(e) => setProfissao(e.target.value)}
                className="w-full border border-naf-gray px-4 py-2 rounded-xl focus:ring-2 focus:ring-naf-blue outline-none transition delay-[80ms] duration-[400ms] ease-in-out"
              >
                <option value="psicologo">Psicólogo(a)</option>
                <option value="arquiteto">Arquiteto(a)</option>
                <option value="advogado">Advogado(a)</option>
                <option value="medico">Médico(a)</option>
                <option value="dentista">Dentista</option>
              </select>
            </div>

            <div
              className={`transition-all duration-[700ms] ease-out delay-[600ms] ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-5"}`}
            >
              <div className="relative flex items-center gap-1 mb-1">
                <label
                  htmlFor="renda_mensal"
                  className="text-sm font-medium text-naf-blue"
                >
                  Renda Mensal Bruta (R$)
                </label>
                <button
                  type="button"
                  className="text-naf-gray hover:text-naf-blue focus:outline-none focus:ring-2 focus:ring-naf-blue focus:rounded-2xl"
                  onClick={() => setShowTooltipRenda(!showTooltipRenda)}
                  onMouseEnter={() => setShowTooltipRenda(true)}
                  onMouseLeave={() => setShowTooltipRenda(false)}
                  aria-label="Visualizar definição de renda mensal bruta"
                >
                  <svg
                    className="w-4 h-4"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                      clipRule="evenodd"
                    />
                  </svg>
                </button>
                {showTooltipRenda && (
                  <div className="absolute z-10 w-64 h-20 p-3 text-sm text-white bg-naf-blue rounded-xl shadow-lg left-12 bottom-8 lg:top-2 lg:left-full ml-2 border border-naf-gray/30">
                    É o valor total que você espera receber por mês com o seu
                    trabalho, antes de qualquer desconto.
                  </div>
                )}
              </div>
              <input
                id="renda_mensal"
                type="number"
                value={renda}
                ref={inputRendaMensalRef}
                onChange={(e) => setRenda(e.target.value)}
                placeholder="Ex: 3000"
                className={`w-full border border-naf-gray px-4 py-2 rounded-xl focus:ring-2 focus:ring-naf-blue ${errors.renda ? "focus:ring-naf-red" : ""} outline-none transition delay-[80ms] duration-[400ms] ease-in-out hover:shadow-sm`}
                aria-invalid={errors.renda}
                aria-errormessage="erro_renda_mensal"
              />
              {errors.renda && (
                <p
                  id="erro_renda_mensal"
                  className="text-naf-red text-sm mt-1 font-medium"
                >
                  {errors.renda}
                </p>
              )}
            </div>

            <div
              className={`transition-all duration-[700ms] ease-out delay-[700ms] ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-5"}`}
            >
              <div className="relative flex items-center gap-1 mb-1">
                <label
                  htmlFor="custos_dedutiveis"
                  className="text-sm font-medium text-naf-blue"
                >
                  Despesas Dedutíveis (Livro Caixa)
                </label>
                <button
                  type="button"
                  className="text-naf-gray hover:text-naf-blue focus:outline-none focus:ring-2 focus:ring-naf-blue focus:rounded-2xl"
                  onClick={() => setShowTooltipCustos(!showTooltipCustos)}
                  onMouseEnter={() => setShowTooltipCustos(true)}
                  onMouseLeave={() => setShowTooltipCustos(false)}
                  aria-label="Visualizar definição de despesas dedutíveis"
                >
                  <svg
                    className="w-4 h-4"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                      clipRule="evenodd"
                    />
                  </svg>
                </button>
                {showTooltipCustos && (
                  <div className="absolute z-10 w-64 h-30 p-3 text-sm text-white bg-naf-blue rounded-xl shadow-lg left-15 bottom-8 lg:top-2 lg:left-full ml-2 border border-naf-gray/30">
                    São os gastos essenciais para o seu trabalho acontecer (ex:
                    aluguel de consultório/escritório, internet, energia). Eles
                    reduzem a base de cálculo do imposto.
                  </div>
                )}
              </div>
              <input
                id="custos_dedutiveis"
                type="number"
                min="0"
                value={custos}
                ref={inputCustosRef}
                onChange={(e) => setCustos(e.target.value)}
                placeholder="Ex: 750"
                className={`w-full border border-naf-gray px-4 py-2 rounded-xl focus:ring-2 focus:ring-naf-blue ${errors.custos ? "focus:ring-naf-red" : ""} outline-none transition delay-[80ms] duration-[400ms] ease-in-out hover:shadow-sm`}
                aria-invalid={errors.custos}
                aria-errormessage="erro_custos_dedutiveis"
              />
              {errors.custos && (
                <p
                  id="erro_custos_dedutiveis"
                  className="text-naf-red text-sm mt-1 font-medium"
                >
                  {errors.custos}
                </p>
              )}
            </div>

            {profissoesFatorR.includes(profissao) && (
              <>
                <div>
                  <label
                    htmlFor="folha_pagamento_pf"
                    className="block mb-1 text-sm font-medium text-naf-blue"
                  >
                    Folha e pró-labore dos últimos 12 meses (R$)
                  </label>
                  <input
                    id="folha_pagamento_pf"
                    type="number"
                    min="0"
                    value={folha12}
                    ref={inputFolhaRef}
                    onChange={(e) => setFolha12(e.target.value)}
                    className={`w-full border border-naf-gray px-4 py-2 rounded-xl focus:ring-2 focus:ring-naf-blue ${errors.folha12 ? "focus:ring-naf-red" : ""} outline-none`}
                    aria-invalid={Boolean(errors.folha12)}
                    aria-errormessage="erro_folha_pf"
                  />
                  {errors.folha12 && (
                    <p
                      id="erro_folha_pf"
                      className="text-naf-red text-sm mt-1 font-medium"
                    >
                      {errors.folha12}
                    </p>
                  )}
                </div>
                <div>
                  <label
                    htmlFor="receita_12_pf"
                    className="block mb-1 text-sm font-medium text-naf-blue"
                  >
                    Receita bruta dos últimos 12 meses (R$)
                  </label>
                  <input
                    id="receita_12_pf"
                    type="number"
                    min="0"
                    value={receita12}
                    ref={inputReceitaRef}
                    onChange={(e) => setReceita12(e.target.value)}
                    className={`w-full border border-naf-gray px-4 py-2 rounded-xl focus:ring-2 focus:ring-naf-blue ${errors.receita12 ? "focus:ring-naf-red" : ""} outline-none`}
                    aria-invalid={Boolean(errors.receita12)}
                    aria-errormessage="erro_receita_12_pf"
                  />
                  {errors.receita12 && (
                    <p
                      id="erro_receita_12_pf"
                      className="text-naf-red text-sm mt-1 font-medium"
                    >
                      {errors.receita12}
                    </p>
                  )}
                </div>
              </>
            )}

            <div
              className={`transition-all duration-[700ms] ease-out delay-[900ms] ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-5"}`}
            >
              <button
                onClick={calcularIRPF}
                disabled={carregando}
                className="w-full bg-naf-blue text-white font-bold py-3 rounded-xl hover:bg-[#0c1825] hover:scale-105 outline-none focus:ring-4 focus:ring-naf-red transition-all duration-[400ms] ease-out shadow-md disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {carregando ? "Calculando..." : "Calcular"}
              </button>
            </div>

            {erroCalculo && (
              <p role="alert" className="text-naf-red text-sm font-medium">
                {erroCalculo}
              </p>
            )}

            {resultado && (
              <div
                className={`bg-gray-50 border border-naf-gray/20 rounded-xl shadow-inner mt-4 p-5 transition-all duration-[400ms] ease-out ${isVisible ? "opacity-100" : "opacity-0"}`}
              >
                <>
                  <div className="space-y-2 text-sm text-naf-blue">
                    <p>
                      <strong>Base de cálculo:</strong> R${" "}
                      {resultado.base.toFixed(2)}
                    </p>
                    <p>
                      <strong>Faixa IRPF:</strong> {resultado.faixa}
                    </p>
                    <p>
                      <strong>Parcela a deduzir:</strong> R${" "}
                      {resultado.parcelaDeduzir.toFixed(2)}
                    </p>
                    <p>
                      <strong>Redutor Lei 15.270/2025:</strong> R${" "}
                      {resultado.redutorLei15270.toFixed(2)}
                    </p>
                  </div>
                  <p className="text-lg font-bold text-naf-red mt-3 pt-3 border-t border-naf-gray/30">
                    IR a pagar: R$ {resultado.imposto.toFixed(2)}
                  </p>
                  <div className="mt-5 pt-3 border-t border-naf-gray/30">
                    <p className="text-sm font-medium text-naf-blue mb-3 text-center">
                      Deseja enviar essa simulação por e-mail?
                    </p>
                    <div className="flex gap-3 justify-center">
                      <button
                        onClick={() => setMostrarEmail(true)}
                        className="bg-naf-blue text-white px-5 py-2 rounded-xl hover:bg-[#0c1825] transition shadow-sm text-sm font-medium"
                      >
                        Sim, enviar
                      </button>
                      <button
                        onClick={() => setMostrarEmail(false)}
                        className="bg-white border border-naf-gray text-naf-blue px-5 py-2 rounded-xl hover:bg-gray-100 transition shadow-sm text-sm font-medium"
                      >
                        Não, obrigado
                      </button>
                    </div>

                    {mostrarEmail && (
                      <div className="mt-4 space-y-3">
                        <label htmlFor="email">Email</label>
                        <input
                          id="email"
                          type="email"
                          value={email}
                          ref={inputEmailRef}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="Digite seu e-mail"
                          className={`w-full border border-naf-gray px-4 py-2 rounded-xl focus:ring-2 focus:ring-naf-blue ${errors.email ? "focus:ring-naf-red" : ""} outline-none text-sm`}
                          aria-invalid={errors.email}
                          aria-errormessage="erro_email"
                        />
                        {errors.email && (
                          <p
                            id="erro_email"
                            className="text-naf-red text-sm font-medium"
                          >
                            {errors.email}
                          </p>
                        )}
                        <button
                          onClick={enviarEmail}
                          className="w-full bg-naf-red text-white py-2 rounded-xl hover:bg-[#a62b18] transition text-sm font-bold shadow-sm"
                        >
                          Enviar resultados
                        </button>
                      </div>
                    )}
                    {mensagemEnvio && (
                      <p className="text-green-600 mt-3 text-sm font-bold text-center">
                        {mensagemEnvio}
                      </p>
                    )}
                  </div>
                </>
              </div>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export default CalculoPF;
