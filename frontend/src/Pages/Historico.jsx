import { useState, useEffect } from "react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { useNavigate } from "react-router-dom";
import api from "../services/api";

export default function Historico() {
  const [calculos, setCalculos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [erroAcao, setErroAcao] = useState("");
  const [simulacaoSelecionada, setSimulacaoSelecionada] = useState(null);
  const [carregandoDetalhe, setCarregandoDetalhe] = useState(false);
  const [idExcluindo, setIdExcluindo] = useState(null);
  const [isVisible, setIsVisible] = useState(false);

  const token = localStorage.getItem("token");
  const navigate = useNavigate();
  const formatarMoeda = (valor) =>
    Number(valor).toLocaleString("pt-BR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  useEffect(() => {
    if (!token) {
      navigate("/");
    }
  }, [token, navigate]);

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 100);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const buscarHistorico = async () => {
      try {
        const response = await api.get("/simulacoes");
        setCalculos(response.data);
      } catch (err) {
        console.error("Erro ao buscar histórico:", err);
        setErro("Não foi possível carregar o seu histórico de simulações.");
      } finally {
        setCarregando(false);
      }
    };

    if (token) buscarHistorico();
  }, [token]);

  const visualizarSimulacao = async (id) => {
    setCarregandoDetalhe(true);
    setErroAcao("");
    setSimulacaoSelecionada(null);
    try {
      const response = await api.get(`/simulacoes/${id}`);
      setSimulacaoSelecionada(response.data);
    } catch (error) {
      console.error("Erro ao buscar detalhes da simulação:", error);
      setErroAcao(
        error.response?.data?.error ||
        "Não foi possível carregar os detalhes da simulação.",
      );
    } finally {
      setCarregandoDetalhe(false);
    }
  };

  const excluirSimulacao = async (id) => {
    if (!window.confirm("Deseja excluir esta simulação do seu histórico?")) {
      return;
    }

    setIdExcluindo(id);
    setErroAcao("");
    try {
      await api.delete(`/simulacoes/${id}`);
      setCalculos((simulacoesAtuais) =>
        simulacoesAtuais.filter((simulacao) => simulacao.id !== id),
      );
      setSimulacaoSelecionada((selecionada) =>
        selecionada?.id === id ? null : selecionada,
      );
    } catch (error) {
      console.error("Erro ao excluir simulação:", error);
      setErroAcao(
        error.response?.data?.error || "Não foi possível excluir a simulação.",
      );
    } finally {
      setIdExcluindo(null);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#EFEFEF]">
      <Navbar />

      <main className="flex-grow flex flex-col items-center py-10 px-4">
        {/* Cabeçalho */}
        <div
          className={`text-center mb-8 transition-all duration-[700ms] ease-out delay-[200ms] ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"}`}
        >
          <h1 className="text-3xl font-bold text-[#132436] mb-2">
            Suas Simulações Salvas
          </h1>
          <p className="text-naf-blue font-medium max-w-xl mx-auto">
            Confira abaixo o histórico de todos os cálculos e comparativos
            tributários guardados em sua conta.
          </p>
        </div>

        {/* Listagem / Tabela */}
        <div
          className={`w-full max-w-5xl bg-white rounded-3xl shadow-xl border border-gray-200 p-6 md:p-8 transition-all duration-[700ms] ease-out delay-[400ms] ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"}`}
        >
          {carregando ? (
            <div className="text-center py-10 text-naf-gray font-medium animate-pulse">
              Carregando histórico do banco de dados...
            </div>
          ) : erro ? (
            <div className="text-center py-10 text-naf-red font-semibold">
              {erro}
            </div>
          ) : calculos.length === 0 ? (
            <div className="text-center py-12">
              <svg
                className="w-16 h-16 text-naf-gray/40 mx-auto mb-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                />
              </svg>
              <p className="text-naf-gray font-medium text-lg">
                Você ainda não realizou nenhuma simulação.
              </p>
              <button
                onClick={() => navigate("/comparativo")}
                className="mt-4 px-6 py-2.5 bg-naf-red text-white font-bold rounded-xl hover:bg-[#a62b18] transition shadow-md"
              >
                Fazer Primeiro Cálculo
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-gray-100 shadow-inner">
              {erroAcao && (
                <p
                  role="alert"
                  className="p-4 text-sm font-medium text-naf-red"
                >
                  {erroAcao}
                </p>
              )}
              <table className="min-w-full text-sm text-gray-700">
                <thead className="bg-[#132436] text-white text-xs uppercase tracking-wider">
                  <tr>
                    <th className="py-4 px-4 text-left">Data</th>
                    <th className="py-4 px-4 text-left">Profissão</th>
                    <th className="py-4 px-4 text-left">Faturamento (Bruto)</th>
                    <th className="py-4 px-4 text-left">Livro Caixa (PF)</th>
                    <th className="py-4 px-4 text-left">Imposto PF</th>
                    <th className="py-4 px-4 text-left">Imposto PJ</th>
                    <th className="py-4 px-4 text-center">Melhor Opção</th>
                    <th className="py-4 px-4 text-right">Economia</th>
                    <th className="py-4 px-4 text-center">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {calculos.map((item) => (
                    <tr
                      key={item.id}
                      className="hover:bg-gray-50/80 transition-colors"
                    >
                      <td className="py-4 px-4 font-medium text-gray-500">
                        {new Date(item.createdAt).toLocaleDateString("pt-BR")}
                      </td>
                      <td className="py-4 px-4 capitalize font-semibold text-naf-blue">
                        {item.profissao?.nome || "—"}
                      </td>
                      <td className="py-4 px-4 font-medium">
                        R$ {formatarMoeda(item.faturamento)}
                      </td>
                      <td className="py-4 px-4 text-gray-500">
                        {item.custos ? `R$ ${formatarMoeda(item.custos)}` : "—"}
                      </td>
                      <td className="py-4 px-4 text-[#CD371F] font-medium">
                        R$ {formatarMoeda(item.impostoPF)}
                      </td>
                      <td className="py-4 px-4 text-[#CD371F] font-medium">
                        R$ {formatarMoeda(item.impostoPJ)}
                      </td>
                      <td className="py-4 px-4 text-center">
                        <span
                          className={`inline-block px-3 py-1 rounded-full text-xs font-bold uppercase ${item.melhorOpcao.includes("PJ")
                              ? "bg-green-50 text-green-700 border border-green-200"
                              : "bg-blue-50 text-blue-700 border border-blue-200"
                            }`}
                        >
                          {item.melhorOpcao.includes("PJ") ? "PJ" : "PF"}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-right font-bold text-green-800">
                        R$ {formatarMoeda(item.economiaMensal)}
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => visualizarSimulacao(item.id)}
                            className="rounded-lg bg-naf-blue px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0c1825]"
                          >
                            Detalhes
                          </button>
                          <button
                            type="button"
                            onClick={() => excluirSimulacao(item.id)}
                            disabled={idExcluindo === item.id}
                            className="rounded-lg bg-naf-red px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#a62b18] disabled:opacity-60"
                          >
                            {idExcluindo === item.id
                              ? "Excluindo..."
                              : "Excluir"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      {carregandoDetalhe && (
        <div
          role="status"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="rounded-2xl bg-white p-6 font-medium text-naf-blue">
            Carregando detalhes...
          </div>
        </div>
      )}

      {simulacaoSelecionada && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="detalhe-simulacao-titulo"
            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between gap-4">
              <h2
                id="detalhe-simulacao-titulo"
                className="text-xl font-bold text-naf-blue"
              >
                Simulação —{" "}
                {simulacaoSelecionada.profissao?.nome || "Profissão"}
              </h2>
              <button
                type="button"
                onClick={() => setSimulacaoSelecionada(null)}
                className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-semibold text-gray-700 hover:bg-gray-100"
              >
                Fechar
              </button>
            </div>
            <p className="mb-4 text-sm text-gray-600">
              Salva em{" "}
              {new Date(simulacaoSelecionada.createdAt).toLocaleString("pt-BR")}
            </p>
            {simulacaoSelecionada.memoriaCalculo ? (
              <pre className="max-h-[65vh] overflow-auto rounded-xl bg-gray-50 p-4 text-xs text-gray-800">
                {JSON.stringify(simulacaoSelecionada.memoriaCalculo, null, 2)}
              </pre>
            ) : (
              <p className="rounded-xl bg-gray-50 p-4 text-sm text-gray-700">
                Esta simulação histórica não possui memória de cálculo
                detalhada. Os valores comparativos salvos continuam disponíveis
                no histórico.
              </p>
            )}
          </section>
        </div>
      )}

      <Footer />
    </div>
  );
}
