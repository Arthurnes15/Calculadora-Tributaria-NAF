import { useState, useEffect, useRef } from "react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { useNavigate } from "react-router-dom";
import html2pdf from "html2pdf.js";
import api from "../services/api";
// ADICIONADO: cálculo do Fator R e formatação da alíquota
import { calcularFatorR, formatarAliquota } from "../utils/fatorR";

export default function Comparativo() {
  const [renda, setRenda] = useState("");
  const [custos, setCustos] = useState("");
  const [errors, setErrors] = useState("");
  const [resultado, setResultado] = useState(null);
  const [isVisible, setIsVisible] = useState(false);
  const [showTooltipRenda, setShowTooltipRenda] = useState(false);
  const [showTooltipCustos, setShowTooltipCustos] = useState(false);
  const [profissao, setProfissao] = useState("psicologo");
  // ADICIONADO: tooltip e valor do campo de pró-labore/folha (Fator R)
  const [showTooltipFolha, setShowTooltipFolha] = useState(false);
  const [folha12, setFolha12] = useState("");
  // ADICIONADO: receita bruta dos últimos 12 meses e seu tooltip
  const [receita12, setReceita12] = useState("");
  const [showTooltipReceita, setShowTooltipReceita] = useState(false);

  const [mostrarEmail, setMostrarEmail] = useState(false);
  const [email, setEmail] = useState("");
  const [mensagemEnvio, setMensagemEnvio] = useState("");
  const [gerandoPdf, setGerandoPdf] = useState(false);
  const [erroPdf, setErroPdf] = useState("");
  /*
    As varíaveis abaixo (inputRendaMensalRef, inputCustosRef, inputFolhaRef, inputReceitaRef, inputEmailRef), são usadas no alerta das mensagens de erro pelos leitores de tela. O hook useRef pode ser usado particularmente para manipular a DOM. Nesse contexto de acessiblidade, os leitores de tela só conseguem ler as mensagens de erro se os inputs (com erros) estiverem com o atributo focus ativo, portanto, na ocorrência de algum erro, através das variáveis abaixo o atributo focus é ativado nos respectivos inputs.

    Para mais detalhes do hook useRef, consulte sua documentação no link abaixo:
    https://react.dev/reference/react/useRef
  */
  const inputRendaMensalRef = useRef(null);
  const inputCustosRef = useRef(null);
  const inputFolhaRef = useRef(null);
  const inputReceitaRef = useRef(null);
  const inputEmailRef = useRef(null);
  const dataEmissaoRef = useRef(null);

  const token = localStorage.getItem("token");
  const navigate = useNavigate();

  useEffect(() => {
    if (!token) {
      navigate("/");
    }
  }, [token, navigate]);

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 100);
    return () => clearTimeout(timer);
  }, []);

  // Profissões que usam Fator R
  const profissoesFatorR = ["medico", "dentista"];

  const rendaNum = parseFloat(renda);
  const custosNum = parseFloat(custos);
  const folhaNum = parseFloat(folha12);
  const receitaNum = parseFloat(receita12);

  const validateForm = () => {
    const newErrors = {};

    if (!rendaNum) {
      inputRendaMensalRef.current.focus();
      newErrors.renda = "Por favor, preencha o campo de renda.";
    } else if (rendaNum <= 0) {
      inputRendaMensalRef.current.focus();
      newErrors.renda = "O valor da renda deve ser maior que zero";
    } else if (rendaNum > 15000) {
      inputRendaMensalRef.current.focus();
      newErrors.renda = "A renda mensal máxima permitido é R$ 15.000,00";
    } else if (isNaN(rendaNum)) {
      inputRendaMensalRef.current.focus();
      newErrors.custos = "Por favor, insira valores válidos.";
    }

    if (!custosNum) {
      inputCustosRef.current.focus();
      newErrors.custos = "Por favor, preencha o campo de despesas.";
    } else if (custosNum <= 0) {
      inputCustosRef.current.focus();
      newErrors.custos = "O valor dos custos deve ser maior que zero";
    } else if (isNaN(custosNum)) {
      inputCustosRef.current.focus();
      newErrors.custos = "Por favor, insira valores válidos.";
    }

    if (profissoesFatorR.includes(profissao)) {
      if (!folhaNum) {
        inputFolhaRef.current.focus();
        newErrors.folha12 = "Por favor, preencha o campo de folha.";
      } else if (folhaNum <= 0) {
        inputFolhaRef.current.focus();
        newErrors.folha12 = "A folha mais deve ser maior que zero";
      } else if (isNaN(folhaNum)) {
        inputFolhaRef.current.focus();
        newErrors.folha12 = "Por favor, insira valores válidos";
      }

      if (!receitaNum) {
        inputReceitaRef.current.focus();
        newErrors.receita12 = "Por favor, preencha o campo de receita bruta.";
      } else if (receitaNum <= 0) {
        inputReceitaRef.current.focus();
        newErrors.receita12 = "A receita bruta deve ser maior que zero";
      } else if (receitaNum > 4800000) {
        inputReceitaRef.current.focus();
        newErrors.receita12 =
          "A receita bruta máxima permitida é R$ 4.800.000,00, conforme limite do Simples Nacional";
      } else if (isNaN(receitaNum)) {
        inputReceitaRef.current.focus();
        newErrors.receita12 = "Por favor, insira valores válidos";
      }
    }

    return newErrors;
  };

  const calcularComparativo = async () => {
    const formErrors = validateForm();

    if (Object.keys(formErrors).length > 0) {
      setErrors(formErrors);
      return;
    }

    setErrors({});

    // Fator R, só para as profissões da lista
    let infoFatorR = null;
    if (profissoesFatorR.includes(profissao)) {
      const folhaNum = parseFloat(folha12);
      const receitaNum = parseFloat(receita12);
      if (isNaN(folhaNum) || folhaNum < 0 || isNaN(receitaNum)) {
        setResultado(
          "Informe a folha de pagamento (com pró-labore) e a receita bruta dos últimos 12 meses.",
        );
        return;
      }
      infoFatorR = calcularFatorR(folhaNum, receitaNum);

      if (!infoFatorR) {
        setResultado(
          "A receita dos últimos 12 meses deve ser maior que zero e de até R$ 4.800.000 (limite do Simples Nacional).",
        );
        return;
      }
    }

    try {
      const response = await api.post("/calculos", {
        tipoProfissao: profissao,
        faturamento: rendaNum,
        custos: custosNum,
        // ADICIONADO: o servidor usa a folha e a receita de 12 meses para o Fator R
        folha12: infoFatorR ? parseFloat(folha12) : undefined,
        receita12: infoFatorR ? parseFloat(receita12) : undefined,
      });

      const { impostoPF, impostoPJ, melhorOpcao, economiaMensal } =
        response.data.calculo;

      const basePF = rendaNum - custosNum;
      let faixaPF = "Isento";
      let parcelaDedutivel = 0;

      if (basePF <= 2428.8) faixaPF = "Isento";
      else if (basePF <= 2826.65) {
        faixaPF = "7,5%";
        parcelaDedutivel = 182.16;
      } else if (basePF <= 3751.05) {
        faixaPF = "15%";
        parcelaDedutivel = 394.16;
      } else if (basePF <= 4664.68) {
        faixaPF = "22,5%";
        parcelaDedutivel = 675.49;
      } else {
        faixaPF = "27,5%";
        parcelaDedutivel = 908.73;
      }

      let aliquotaPJ = profissao === "advogado" ? "4,5%" : "6%";
      const salario28 = rendaNum * 0.28;
      const salarioMin = 1621;
      const salarioBase = salario28 < salarioMin ? salarioMin : salario28;
      const inss = salarioBase * 0.11;

      const siglaVencedora = melhorOpcao.includes("PJ") ? "PJ" : "PF";

      // ADICIONADO: com Fator R, refaz a PJ e a comparação com a alíquota efetiva
      let simplesPJ = rendaNum * (profissao === "advogado" ? 0.045 : 0.06);
      let totalPJ = impostoPJ;
      let melhor = melhorOpcao;
      let sigla = siglaVencedora;
      let economia = economiaMensal;

      if (infoFatorR) {
        simplesPJ = rendaNum * infoFatorR.aliquotaEfetiva;
        aliquotaPJ = formatarAliquota(infoFatorR.aliquotaEfetiva);
        totalPJ = simplesPJ + inss;
        sigla = totalPJ < impostoPF ? "PJ" : "PF";
        melhor = sigla === "PJ" ? "Pessoa Jurídica (PJ)" : "Pessoa Física (PF)";
        economia = Math.abs(impostoPF - totalPJ);
      }

      setResultado({
        renda: rendaNum,
        custos: custosNum,
        pf: {
          base: basePF,
          faixa: faixaPF,
          parcelaDedutivel,
          imposto: impostoPF,
        },
        pj: {
          simples: simplesPJ,
          aliquota: aliquotaPJ,
          salarioBase,
          inss,
          aliquotaInss: "11%",
          total: totalPJ,
        },
        maisVantajoso: melhor,
        siglaVencedora: sigla,
        diferenca: economia,
        // ADICIONADO: ficam undefined nas profissões sem Fator R
        fatorR: infoFatorR?.fatorR,
        anexo: infoFatorR?.anexo,
      });

      setMostrarEmail(false);
      setMensagemEnvio("");
    } catch (error) {
      console.error("Erro ao salvar comparativo no banco:", error);
      const mensagemErro =
        error.response?.data?.error ||
        "Erro ao processar o comparativo no servidor.";
      setResultado(mensagemErro);
    }
  };

  const enviarEmail = () => {
    const newErros = {};
    if (!email) {
      inputEmailRef.current.focus();
      newErros.email = "Por favor, preencha o campo de email";
      setErrors(newErros);
      return;
    } else if (!email.includes("@")) {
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

  const gerarPDF = async () => {
    setGerandoPdf(true);
    setErroPdf("");
    const elemento = document.getElementById("resultado-comparativo");

    if (!elemento) {
      const error = new Error("A área do relatório PDF não foi encontrada.");
      console.error("Falha ao processar o arquivo PDF:", error);
      setErroPdf(error.message);
      setGerandoPdf(false);
      return;
    }

    try {
      if (dataEmissaoRef.current) {
        dataEmissaoRef.current.textContent = `Emitido em: ${new Date().toLocaleString("pt-BR")}`;
      }

      const opcoes = {
        margin: 10,
        filename: `Comparativo_Tributario_${profissao}.pdf`,
        image: { type: "jpeg", quality: 0.98 },
        html2canvas: {
          scale: 2,
          useCORS: true,
          backgroundColor: "#ffffff",
          onclone: (documentoClonado) => {
            const elementos = documentoClonado.querySelectorAll(
              "#resultado-comparativo, #resultado-comparativo *",
            );
            const canvas = documentoClonado.createElement("canvas");
            const contexto = canvas.getContext("2d", {
              willReadFrequently: true,
            });
            const coresConvertidas = new Map();
            if (!contexto) {
              throw new Error(
                "Não foi possível preparar as cores do relatório para exportação.",
              );
            }

            const converterCor = (cor) => {
              if (!cor.includes("oklch")) return cor;
              if (coresConvertidas.has(cor)) return coresConvertidas.get(cor);

              contexto.clearRect(0, 0, 1, 1);
              contexto.fillStyle = cor;
              contexto.fillRect(0, 0, 1, 1);
              const [vermelho, verde, azul, alfa] = contexto.getImageData(
                0,
                0,
                1,
                1,
              ).data;
              const corConvertida = `rgba(${vermelho}, ${verde}, ${azul}, ${alfa / 255})`;
              coresConvertidas.set(cor, corConvertida);
              return corConvertida;
            };

            const propriedadesDeCor = [
              "color",
              "backgroundColor",
              "borderTopColor",
              "borderRightColor",
              "borderBottomColor",
              "borderLeftColor",
              "outlineColor",
              "textDecorationColor",
            ];

            elementos.forEach((elementoClonado) => {
              const estilos =
                documentoClonado.defaultView.getComputedStyle(elementoClonado);
              propriedadesDeCor.forEach((propriedade) => {
                const cor = estilos[propriedade];
                if (cor.includes("oklch")) {
                  const propriedadeCss = propriedade.replace(
                    /[A-Z]/g,
                    (letra) => `-${letra.toLowerCase()}`,
                  );
                  elementoClonado.style.setProperty(
                    propriedadeCss,
                    converterCor(cor),
                    "important",
                  );
                }
              });

              ["boxShadow", "textShadow"].forEach((propriedade) => {
                const sombra = estilos[propriedade];
                if (sombra.includes("oklch")) {
                  const propriedadeCss = propriedade.replace(
                    /[A-Z]/g,
                    (letra) => `-${letra.toLowerCase()}`,
                  );
                  elementoClonado.style.setProperty(
                    propriedadeCss,
                    sombra.replace(/oklch\([^)]*\)/g, converterCor),
                    "important",
                  );
                }
              });
            });
          },
        },
        jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
        pagebreak: { mode: ["css", "legacy"] },
      };

      const pdf = await html2pdf().set(opcoes).from(elemento).outputPdf("blob");
      if (!(pdf instanceof Blob) || pdf.size === 0) {
        throw new Error("O arquivo PDF gerado está vazio.");
      }

      const urlPdf = URL.createObjectURL(pdf);
      const linkDownload = document.createElement("a");
      linkDownload.href = urlPdf;
      linkDownload.download = `Comparativo_Tributario_${profissao}.pdf`;
      linkDownload.style.display = "none";
      document.body.appendChild(linkDownload);
      linkDownload.click();
      linkDownload.remove();
      window.setTimeout(() => URL.revokeObjectURL(urlPdf), 1000);
    } catch (error) {
      console.error("Falha ao processar o arquivo PDF:", error);
      setErroPdf(
        error instanceof Error
          ? `Não foi possível gerar o PDF: ${error.message}`
          : "Não foi possível gerar o PDF. Tente novamente.",
      );
    } finally {
      setGerandoPdf(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-naf-light">
      <Navbar />

      <main className="flex-grow flex flex-col items-center py-10 px-4">
        {/* CABEÇALHO DA PÁGINA */}
        <div
          className={`text-center mb-8 transition-all duration-[700ms] ease-out delay-[200ms] ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"}`}
        >
          <h1 className="text-3xl font-bold text-naf-blue mb-2">
            Descubra onde você paga menos impostos
          </h1>
          <p className="text-naf-blue font-medium max-w-xl mx-auto">
            Preencha os dados abaixo e o sistema fará um raio-x completo
            comparando o regime como Autônomo (PF) e como Empresa (PJ).
          </p>
        </div>

        {/* CONTAINER DOS INPUTS */}
        <div
          className={`w-full max-w-4xl bg-white rounded-3xl shadow-xl border border-gray-200 transition-all duration-[700ms] ease-out delay-[400ms] ${
            isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
          }`}
        >
          <div className="p-6 md:p-8 grid grid-cols-1 md:grid-cols-3 gap-6 items-end">
            <div className="w-full">
              <label
                htmlFor="occupation"
                className="block mb-2 text-sm font-medium text-naf-blue"
              >
                Sua Profissão
              </label>
              <select
                id="occupation"
                value={profissao}
                onChange={(e) => setProfissao(e.target.value)}
                className="w-full border border-gray-300 px-4 py-3 rounded-xl focus:ring-2 focus:ring-naf-blue outline-none transition cursor-pointer"
              >
                <option value="psicologo">Psicólogo(a)</option>
                <option value="arquiteto">Arquiteto(a)</option>
                <option value="advogado">Advogado(a)</option>
                <option value="medico">Médico(a)</option>
                <option value="dentista">Dentista</option>
              </select>
            </div>

            <div className="w-full">
              <div className="relative flex items-center gap-1 mb-2">
                <label
                  htmlFor="renda_mensal"
                  className="text-sm font-medium text-naf-blue"
                >
                  Renda Mensal (R$)
                </label>
                <button
                  type="button"
                  className="text-gray-400 hover:text-naf-blue focus:ring-2 focus:ring-naf-blue rounded-2xl outline-none cursor-help"
                  onClick={() => setShowTooltipRenda(!showTooltipRenda)}
                  onMouseEnter={() => setShowTooltipRenda(true)}
                  onMouseLeave={() => setShowTooltipRenda(false)}
                  aria-label="Visualizar a definição de renda mensal"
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
                  <div className="absolute z-10 w-64 h-16 p-3 text-sm text-white bg-naf-blue rounded-xl shadow-lg left-15 bottom-8 lg:top-2 lg:left-full ml-2 border border-naf-gray/30">
                    Sua receita bruta total prevista para o mês.
                  </div>
                )}
              </div>
              <input
                id="renda_mensal"
                type="number"
                value={renda}
                ref={inputRendaMensalRef}
                onChange={(e) => setRenda(e.target.value)}
                max="15000"
                placeholder="Ex: 5000"
                className={`w-full border border-gray-300 px-4 py-3 rounded-xl focus:ring-2 focus:ring-naf-blue ${errors.renda ? "focus:ring-naf-red" : ""} outline-none transition`}
                aria-invalid={errors.renda}
                aria-errormessage="erro_renda"
              />
              {errors.renda && (
                <p
                  id="erro_renda"
                  className="text-naf-red text-xs mt-1 absolute font-medium"
                >
                  {errors.renda}
                </p>
              )}
            </div>

            <div className="w-full">
              <div className="relative flex items-center gap-1 mb-2">
                <label
                  htmlFor="custos_dedutiveis"
                  className="text-sm font-medium text-naf-blue"
                >
                  Custos Dedutíveis (R$)
                </label>
                <button
                  type="button"
                  className="text-gray-400 hover:text-naf-blue focus:ring-2 focus:ring-naf-blue focus:rounded-2xl outline-none cursor-help"
                  onClick={() => setShowTooltipCustos(!showTooltipCustos)}
                  onMouseEnter={() => setShowTooltipCustos(true)}
                  onMouseLeave={() => setShowTooltipCustos(false)}
                  aria-label="Visualizar a definição de custos dedutíveis"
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
                  <div className="absolute z-10 w-64 h-20 p-3 text-sm text-white bg-naf-blue rounded-xl shadow-lg left-15 bottom-8 lg:top-2 lg:left-full ml-2 border border-naf-gray/30">
                    Despesas do seu negócio (aluguel, internet, etc). Usado
                    apenas para abater a base da PF.
                  </div>
                )}
              </div>
              <input
                id="custos_dedutiveis"
                type="number"
                value={custos}
                ref={inputCustosRef}
                onChange={(e) => setCustos(e.target.value)}
                placeholder="Ex: 800"
                className={`w-full border border-gray-300 px-4 py-3 rounded-xl focus:ring-2 focus:ring-naf-blue ${errors.custos ? "focus:ring-naf-red" : ""} outline-none transition`}
                aria-invalid={errors.custos}
                aria-errormessage="erro_custos_dedutiveis"
              />
              {errors.custos && (
                <p
                  id="erro_custos_dedutiveis"
                  className="text-naf-red text-xs mt-1 absolute font-medium"
                >
                  {errors.custos}
                </p>
              )}
            </div>
            {/* ADICIONADO: campos que só aparecem para profissões com Fator R */}
            {profissoesFatorR.includes(profissao) && (
              <>
                <div className="w-full">
                  <div className="relative flex items-center gap-1 mb-2">
                    <label
                      htmlFor="folha_pagamento_pro_labore"
                      className="text-sm font-medium text-naf-blue"
                    >
                      Folha de pagamento + pró-labore dos últimos 12 meses (R$)
                    </label>
                    <button
                      type="button"
                      className="text-gray-400 hover:text-naf-blue focus:outline-none focus:ring-2 focus:ring-naf-blue focus:rounded-2xl cursor-help"
                      onClick={() => setShowTooltipFolha(!showTooltipFolha)}
                      onMouseEnter={() => setShowTooltipFolha(true)}
                      onMouseLeave={() => setShowTooltipFolha(false)}
                      aria-label="Visualizar a definição de folha de pagamento mais pró-labore"
                    >
                      <svg
                        className="w-4 h-4 shrink-0"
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
                    {showTooltipFolha && (
                      <div className="absolute z-10 w-64 h-30 p-3 text-sm text-white bg-naf-blue rounded-xl shadow-lg left-15 bottom-8 lg:top-2 lg:left-full ml-2 border border-naf-gray/30">
                        Some, nos 12 meses anteriores, os salários brutos, o
                        pró-labore dos sócios e os encargos (INSS patronal,
                        FGTS, 13º e férias). Não entram distribuição de lucros
                        nem aluguéis.
                      </div>
                    )}
                  </div>
                  <input
                    id="folha_pagamento_pro_labore"
                    type="number"
                    min="0"
                    value={folha12}
                    ref={inputFolhaRef}
                    onChange={(e) => setFolha12(e.target.value)}
                    placeholder="Ex: 33600"
                    className={`w-full border border-gray-300 px-4 py-3 rounded-xl focus:ring-2 focus:ring-naf-blue ${errors.folha12 ? "focus:ring-naf-red" : ""} outline-none transition`}
                    aria-invalid={errors.folha12}
                    aria-errormessage="erro_folha12"
                  />
                  {errors.folha12 && (
                    <p
                      id="erro_folha12"
                      className="text-naf-red text-xs mt-1 absolute font-medium"
                    >
                      {errors.folha12}
                    </p>
                  )}
                </div>

                <div className="w-full">
                  <div className="relative flex items-center gap-1 mb-2">
                    <label
                      htmlFor="receita_bruta"
                      className="text-sm font-medium text-naf-blue"
                    >
                      Receita bruta dos últimos 12 meses (R$)
                    </label>
                    <button
                      type="button"
                      className="text-gray-400 hover:text-naf-blue focus:outline-none focus:ring-2 focus:ring-naf-blue focus:rounded-2xl cursor-help"
                      onClick={() => setShowTooltipReceita(!showTooltipReceita)}
                      onMouseEnter={() => setShowTooltipReceita(true)}
                      onMouseLeave={() => setShowTooltipReceita(false)}
                      aria-label="Visualizar a definição de receita bruta"
                    >
                      <svg
                        className="w-4 h-4 shrink-0"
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
                    {showTooltipReceita && (
                      <div className="absolute z-10 w-64 h-36 p-3 text-sm text-white bg-naf-blue rounded-xl shadow-lg left-15 bottom-8 lg:top-2 lg:left-full ml-2 border border-naf-gray/30">
                        Total faturado nos 12 meses anteriores, sem descontar
                        despesas nem tributos. Dividindo a folha por esse valor,
                        tem-se o Fator R: com 28% ou mais, Anexo III; abaixo
                        disso, Anexo V.
                      </div>
                    )}
                  </div>
                  <input
                    id="receita_bruta"
                    type="number"
                    min="0"
                    value={receita12}
                    ref={inputReceitaRef}
                    onChange={(e) => setReceita12(e.target.value)}
                    placeholder="Ex: 120000"
                    className={`w-full border border-gray-300 px-4 py-3 rounded-xl focus:ring-2 focus:ring-naf-blue ${errors.receita12 ? "focus:ring-naf-red" : ""} outline-none transition`}
                    aria-invalid={errors.receita12}
                    aria-errormessage="erro_receita12"
                  />
                  {errors.receita12 && (
                    <p
                      id="erro_receita12"
                      className="text-naf-red text-sm mt-1 font-medium"
                    >
                      {errors.receita12}
                    </p>
                  )}
                </div>
              </>
            )}
          </div>

          <div className="px-6 md:px-8 pb-8">
            <button
              onClick={calcularComparativo}
              className="w-full bg-naf-red text-white mt-4 font-bold py-4 rounded-xl hover:bg-naf-red hover:scale-[1.01] focus:ring-4 focus:ring-naf-blue outline-none transition-all duration-[400ms] ease-out shadow-md text-lg cursor-pointer"
            >
              Analisar Vantagem Tributária
            </button>
          </div>

          {/* ÁREA DE RESULTADOS E PDF */}
          {resultado && typeof resultado === "string" ? (
            <p className="text-naf-red font-medium text-center pb-8">
              {resultado}
            </p>
          ) : (
            resultado && (
              <div className="border-t border-gray-200 bg-gray-50 rounded-b-3xl">
                <div
                  id="resultado-comparativo"
                  className="p-6 md:p-8 bg-[#ffffff]"
                >
                  <header className="mb-6 border-b-2 border-naftext-naf-blue pb-4 text-center">
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-nafring-naf-red">
                      Núcleo de Apoio Contábil e Fiscal
                    </p>
                    <h2 className="mt-1 text-xl font-extrabold text-naf-blue">
                      NAF | Universidade Christus
                    </h2>
                    <p
                      ref={dataEmissaoRef}
                      className="mt-2 text-xs text-gray-600"
                    >
                      Data e hora registradas na emissão do PDF.
                    </p>
                    <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">
                      Os valores apresentados são estimativas para fins
                      informativos e não substituem orientação contábil ou
                      fiscal.
                    </p>
                  </header>

                  <div
                    className="mb-8 p-6 rounded-2xl border-2 text-center shadow-sm"
                    style={{
                      borderColor:
                        resultado.siglaVencedora === "PJ"
                          ? "#22c55e"
                          : "#3b82f6",
                      backgroundColor:
                        resultado.siglaVencedora === "PJ"
                          ? "#f0fdf4"
                          : "#eff6ff",
                    }}
                  >
                    <h3 className="text-xl font-bold text-[#1f2937] mb-1">
                      A melhor opção para você é:
                    </h3>
                    <p
                      className="text-3xl font-extrabold mb-2"
                      style={{
                        color:
                          resultado.siglaVencedora === "PJ"
                            ? "#16a34a"
                            : "#2563eb",
                      }}
                    >
                      {resultado.maisVantajoso}
                    </p>
                    <p className="text-[#374151] font-medium">
                      Atuando como {resultado.siglaVencedora}, você tem uma{" "}
                      <span className="font-bold underline decoration-2">
                        economia de R$ {resultado.diferenca.toFixed(2)}
                      </span>{" "}
                      todos os meses.
                    </p>
                  </div>

                  <section className="mb-8 rounded-xl border border-gray-200 p-5">
                    <h3 className="mb-4 text-center font-bold uppercase tracking-wider text-sm text-naf-blue">
                      Comparativo mensal de tributos
                    </h3>
                    <div className="space-y-4">
                      {[
                        {
                          nome: "Pessoa Física (PF)",
                          valor: resultado.pf.imposto,
                          cor: "#3b82f6",
                        },
                        {
                          nome: "Pessoa Jurídica (PJ)",
                          valor: resultado.pj.total,
                          cor: "#16a34a",
                        },
                      ].map((item) => {
                        const maiorValor = Math.max(
                          resultado.pf.imposto,
                          resultado.pj.total,
                          1,
                        );
                        return (
                          <div key={item.nome}>
                            <div className="mb-1 flex justify-between gap-3 text-sm">
                              <span className="font-semibold text-[#374151]">
                                {item.nome}
                              </span>
                              <span className="font-bold text-naf-blue">
                                R$ {item.valor.toFixed(2)}
                              </span>
                            </div>
                            <div className="h-5 overflow-hidden rounded-full bg-gray-100">
                              <div
                                className="h-full rounded-full"
                                style={{
                                  width: `${(item.valor / maiorValor) * 100}%`,
                                  backgroundColor: item.cor,
                                }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <p className="mt-3 text-center text-xs text-gray-500">
                      Comparação dos valores mensais estimados na mesma escala.
                    </p>
                  </section>

                  <h4 className="text-center font-bold text-naf-blue mb-4 uppercase tracking-wider text-sm">
                    Resumo Detalhado dos Cálculos
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div
                      className="p-5 rounded-xl border-2 shadow-md"
                      style={{
                        borderColor:
                          resultado.siglaVencedora === "PF"
                            ? "#3b82f6"
                            : "#e5e7eb",
                        backgroundColor:
                          resultado.siglaVencedora === "PF"
                            ? "#ffffff"
                            : "#f3f4f6",
                        opacity: resultado.siglaVencedora === "PF" ? 1 : 0.7,
                      }}
                    >
                      <h3 className="font-bold text-xl text-naf-blue mb-4 border-b border-[#e5e7eb] pb-2 flex items-center justify-between">
                        Pessoa Física (PF){" "}
                        {resultado.siglaVencedora === "PF" && (
                          <span className="text-xs bg-[#eff6ff] text-[#1d4ed8] px-2 py-1 rounded-full uppercase">
                            Recomendado
                          </span>
                        )}
                      </h3>
                      <div className="space-y-3 text-sm text-[#374151]">
                        <div className="flex justify-between">
                          <span>Base de Cálculo:</span>{" "}
                          <span className="font-semibold">
                            R$ {resultado.pf.base.toFixed(2)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Faixa IRPF:</span>{" "}
                          <span className="font-semibold">
                            {resultado.pf.faixa}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Dedução Permitida:</span>{" "}
                          <span className="font-semibold text-[#16a34a]">
                            - R$ {resultado.pf.parcelaDedutivel.toFixed(2)}
                          </span>
                        </div>
                      </div>
                      <div className="mt-5 pt-3 border-t border-[#e5e7eb] flex justify-between items-end">
                        <span className="font-bold text-naf-blue">
                          Custo Mensal:
                        </span>
                        <span className="text-2xl font-black text-nafring-naf-red">
                          R$ {resultado.pf.imposto.toFixed(2)}
                        </span>
                      </div>
                    </div>

                    <div
                      className="p-5 rounded-xl border-2 shadow-md"
                      style={{
                        borderColor:
                          resultado.siglaVencedora === "PJ"
                            ? "#22c55e"
                            : "#e5e7eb",
                        backgroundColor:
                          resultado.siglaVencedora === "PJ"
                            ? "#ffffff"
                            : "#f3f4f6",
                        opacity: resultado.siglaVencedora === "PJ" ? 1 : 0.7,
                      }}
                    >
                      <h3 className="font-bold text-xl text-naf-blue mb-4 border-b border-[#e5e7eb] pb-2 flex items-center justify-between">
                        Pessoa Jurídica (PJ){" "}
                        {resultado.siglaVencedora === "PJ" && (
                          <span className="text-xs bg-[#f0fdf4] text-[#15803d] px-2 py-1 rounded-full uppercase">
                            Recomendado
                          </span>
                        )}
                      </h3>
                      <div className="space-y-3 text-sm text-[#374151]">
                        <div className="flex justify-between">
                          <span>Simples ({resultado.pj.aliquota}):</span>{" "}
                          <span className="font-semibold">
                            R$ {resultado.pj.simples.toFixed(2)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Pró-labore base:</span>{" "}
                          <span className="font-semibold">
                            R$ {resultado.pj.salarioBase.toFixed(2)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>INSS Mensal (11%):</span>{" "}
                          <span className="font-semibold">
                            R$ {resultado.pj.inss.toFixed(2)}
                          </span>
                        </div>
                        {/* ADICIONADO: só aparece quando há Fator R */}
                        {resultado.fatorR !== undefined && (
                          <>
                            <div className="flex justify-between">
                              <span>Fator R:</span>{" "}
                              <span className="font-semibold">
                                {(resultado.fatorR * 100).toFixed(2)}%
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span>Anexo aplicado:</span>{" "}
                              <span className="font-semibold">
                                Anexo {resultado.anexo}
                              </span>
                            </div>
                          </>
                        )}
                      </div>
                      <div className="mt-5 pt-3 border-t border-[#e5e7eb] flex justify-between items-end">
                        <span className="font-bold text-naf-blue">
                          Custo Mensal:
                        </span>
                        <span className="text-2xl font-black text-nafring-naf-red">
                          R$ {resultado.pj.total.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <section className="mt-8" style={{ breakBefore: "page" }}>
                    <h3 className="mb-3 text-center font-bold uppercase tracking-wider text-sm text-naf-blue">
                      Memória de cálculo mensal
                    </h3>
                    <div className="overflow-hidden rounded-xl border border-gray-200">
                      <table className="w-full border-collapse text-left text-xs sm:text-sm">
                        <thead className="bg-naftext-naf-blue text-white">
                          <tr>
                            <th className="p-3">Tributo</th>
                            <th className="p-3">Base de cálculo</th>
                            <th className="p-3">Alíquota aplicada</th>
                            <th className="p-3 text-right">Valor estimado</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 text-gray-700">
                          <tr>
                            <td className="p-3 font-semibold">IRPF (PF)</td>
                            <td className="p-3">
                              R$ {resultado.pf.base.toFixed(2)}
                            </td>
                            <td className="p-3">
                              {resultado.pf.faixa} (parcela a deduzir: R${" "}
                              {resultado.pf.parcelaDedutivel.toFixed(2)})
                            </td>
                            <td className="p-3 text-right font-semibold">
                              R$ {resultado.pf.imposto.toFixed(2)}
                            </td>
                          </tr>
                          <tr>
                            <td className="p-3 font-semibold">
                              Simples Nacional (PJ)
                            </td>
                            <td className="p-3">
                              R$ {resultado.renda.toFixed(2)} (faturamento)
                            </td>
                            <td className="p-3">
                              {resultado.pj.aliquota}
                              {resultado.anexo
                                ? ` (Anexo ${resultado.anexo})`
                                : ""}
                            </td>
                            <td className="p-3 text-right font-semibold">
                              R$ {resultado.pj.simples.toFixed(2)}
                            </td>
                          </tr>
                          <tr>
                            <td className="p-3 font-semibold">
                              INSS sobre pró-labore (PJ)
                            </td>
                            <td className="p-3">
                              R$ {resultado.pj.salarioBase.toFixed(2)}
                            </td>
                            <td className="p-3">{resultado.pj.aliquotaInss}</td>
                            <td className="p-3 text-right font-semibold">
                              R$ {resultado.pj.inss.toFixed(2)}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                    <p className="mt-2 text-xs text-gray-500">
                      Base PF = faturamento de R$ {resultado.renda.toFixed(2)}{" "}
                      menos custos dedutíveis de R${" "}
                      {resultado.custos.toFixed(2)}. O IRPF considera a faixa e
                      a parcela a deduzir exibidas acima.
                      {resultado.fatorR !== undefined &&
                        ` Fator R de ${(resultado.fatorR * 100).toFixed(2)}%, aplicado ao Anexo ${resultado.anexo}.`}
                    </p>
                  </section>
                </div>

                <div className="px-6 md:px-8 pb-8 pt-4 flex flex-col gap-4 border-t border-gray-200">
                  <button
                    onClick={gerarPDF}
                    disabled={gerandoPdf}
                    className={`w-full bg-naf-blue text-white font-bold py-3 rounded-xl transition-all duration-[400ms] shadow-md flex items-center justify-center gap-2 cursor-pointer ${gerandoPdf ? "opacity-70 cursor-wait" : "hover:bg-[#0c1825] hover:-translate-y-1"}`}
                  >
                    <svg
                      className={`w-5 h-5 ${gerandoPdf ? "animate-bounce" : ""}`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                      ></path>
                    </svg>
                    {gerandoPdf
                      ? "Gerando PDF..."
                      : "Baixar Relatório Oficial em PDF"}
                  </button>
                  {erroPdf && (
                    <p
                      role="alert"
                      className="text-center text-sm font-medium text-nafring-naf-red"
                    >
                      {erroPdf}
                    </p>
                  )}

                  <div className="text-center mt-2">
                    <button
                      onClick={() => setMostrarEmail(!mostrarEmail)}
                      className="text-sm font-bold text-gray-500 hover:text-naf-blue transition-colors underline cursor-pointer bg-transparent border-none"
                    >
                      Deseja enviar os resultados para o seu e-mail?
                    </button>
                  </div>

                  {mostrarEmail && (
                    <div className="mt-2 space-y-3 p-4 bg-white border border-gray-300 rounded-xl shadow-sm">
                      <label
                        htmlFor="email"
                        className="block text-sm font-medium text-naf-blue"
                      >
                        Qual e-mail deve receber a simulação?
                      </label>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          id="email"
                          type="email"
                          value={email}
                          ref={inputEmailRef}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="contato@exemplo.com"
                          className={`flex-grow border border-gray-300 px-4 py-2 rounded-xl focus:ring-2 focus:ring-naf-blue ${errors.email ? "focus:ring-naf-red" : ""} outline-none text-sm`}
                          aria-invalid={errors.email}
                          aria-errormessage="erro_email"
                        />
                        <button
                          onClick={enviarEmail}
                          className="bg-naf-red ring-2 ring-naf-blue outline-none text-white px-6 py-2 rounded-xl hover:bg-[#a62b18] transition text-sm font-bold cursor-pointer shadow-sm"
                        >
                          Enviar Agora
                        </button>
                      </div>
                      {errors.email && (
                        <p
                          id="erro_email"
                          className="text-naf-red text-sm font-medium"
                        >
                          {errors.email}
                        </p>
                      )}
                      {mensagemEnvio && (
                        <p className="text-sm font-bold text-green-600">
                          {mensagemEnvio}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                <div className="px-6 md:px-8 pb-8 pt-6 border-t border-gray-200 bg-white rounded-b-3xl">
                  <div className="text-center mb-4">
                    <h4 className="font-bold text-naf-blue uppercase tracking-wider text-sm flex items-center justify-center gap-2">
                      <svg
                        className="w-5 h-5 text-nafring-naf-red"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z"
                          clipRule="evenodd"
                        />
                      </svg>
                      Conteúdo Recomendado Para Você
                    </h4>
                    <p className="text-sm text-gray-500">
                      Separamos este vídeo do Sebrae para te ajudar a entender
                      melhor o regime {resultado.siglaVencedora}.
                    </p>
                  </div>

                  <div className="aspect-video w-full max-w-2xl mx-auto rounded-xl overflow-hidden shadow-lg border border-gray-200">
                    {resultado.siglaVencedora === "PJ" ? (
                      <iframe
                        className="w-full h-full"
                        src="https://www.youtube.com/embed/yMlNDLDlk2c"
                        title="Como funciona o Simples Nacional"
                        frameBorder="0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      ></iframe>
                    ) : (
                      <iframe
                        className="w-full h-full"
                        src="https://www.youtube.com/embed/QtPQq3di4xI"
                        title="Como fazer o Carnê-Leão e Livro Caixa"
                        frameBorder="0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      ></iframe>
                    )}
                  </div>
                </div>
              </div>
            )
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
