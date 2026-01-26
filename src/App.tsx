import { useMemo, useState } from "react";
import jsPDF from "jspdf";
import "./styles.css";
import logo from "./assets/classic-grill.png";

// ==========================================
// 1. DADOS E TABELAS
// ==========================================

const BRL = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

// Função para duplicar o valor (Transformar Custo em Venda)
const venda = (v: number) => v * 2;

const grelhasCompraSmart = {
  Parrilla: { 412: 9111.02, 538: 9349.99, 646: 9616.58, 772: 9891.64, 880: 10144.42, 1017: 10397.21 },
  Uruguaia: { 412: 8633.95, 538: 8965.28, 646: 9305.85, 772: 9605.61, 880: 9941.56, 1017: 10277.51 },
};

const grelhasCompraManivela = {
  Parrilla: { 412: 5516.95, 538: 5804.04, 646: 6076.18, 772: 6427.46, 880: 6707.08, 1017: 6986.69 },
  Uruguaia: { 412: 5081.66, 538: 5419.47, 646: 5760.04, 772: 6126.76, 880: 6465.95, 1017: 6805.09 },
};

const espetosCompraSmartManivela = {
  3: { total: 1373.03, lateral: 2586.73 },
  5: { total: 1851.94, lateral: 3121.15 },
  7: { total: 2330.88, lateral: 3699.3 },
  9: { total: 2809.8, lateral: 4293.04 },
  11: { total: 3288.73, lateral: 4882.32 },
  13: { total: 3767.66, lateral: 5447.6 },
  15: { total: 4128.58, lateral: 5841.43 },
};

const descansoCompraSmartManivela = {
  Parrilla: { 412: 1216.49, 538: 1314.76, 646: 1440.55, 772: 1583.09, 880: 1695.13, 1017: 1875.78 },
  Uruguaia: { 412: 762.27, 538: 948.48, 646: 1139.46, 772: 1296.72, 880: 1485.31, 1017: 1521.28 },
};

// Tabelas Manual (Valores de Custo)
const grelhasAcopladaCompraManual = {
  Uruguaia: { 360: 753.94, 470: 904.99 },
  Parrilla: { 370: 884.84, 485: 995.62 },
} as const;

const grelhasLateraisCompraManual = {
  Uruguaia: { 270: 1080.7, 340: 1210.3, 360: 1276.87, 440: 1408.69, 470: 1505.26 },
  Parrilla: { 290: 1261.32, 340: 1378.91, 370: 1443.58, 440: 1574.69, 485: 1684.96 }
} as const;

// Estrutura: [Sistema][Qtd Espetos][Faixa] = Preço Custo
const maquinaManualTabela: any = {
  Sextavado: {
    3: { "330-415": 2319.58 },
    5: { "415-535": 2928.74 },
    7: { "535-660": 3468.09 },
    9: { "650-765": 3949.89 },
    11: { "765-885": 4525.34 },
    13: { "885-1000": 5070.61 }
  },
  Triangular: {
    3: { "330-415": 2848.12 },
    5: { "415-535": 3459.48 },
    7: { "535-660": 4103.74 },
    9: { "650-765": 4733.00 },
    11: { "765-885": 5366.99 },
    13: { "885-1000": 6016.16 }
  }
};

const precoEspeto = { Sextavado: 95, Triangular: 217 }; // Custo unitário
const tabelaGarfo: any = {
  Sextavado: { 1: 42, 2: 61, 4: 100 }, // Custo
  Triangular: { 1: 74, 2: 102, 4: 154 } // Custo
};

// Constantes
const FECHAMENTO_LATERAL = 323; // VALOR FINAL
const ALTURA_SMART_MANIVELA = 470;
const ALTURA_MANUAL = 430;
const PROFUNDIDADE_MAQUINA = 130;
const PROFUNDIDADE_GRELHA = 400;
const ALTURA_MAXIMA_MAQUINA = 640;
const PRECO_CHAPA_LATERAL_MM = 678.03 / 1000; // Custo por mm
const PRECO_CHAPA_SUPERIOR_MM = 537.06 / 1000; // Custo por mm

const chapaMinimaBase: Record<number, number> = { 412: 499, 538: 616, 646: 715, 772: 851, 880: 967, 1017: 1080 };
const chapaMinimaEspetos: Record<number, number> = { 3: 330, 5: 436, 7: 553, 9: 670, 11: 787, 13: 904, 15: 1020 };

// ==========================================
// 2. COMPONENTE PRINCIPAL
// ==========================================

export default function App() {
  // States Gerais
  const [sistema, setSistema] = useState<"Smart" | "Manivela" | "Manual" | "">("");
  const [tipoGrelha, setTipoGrelha] = useState<"Parrilla" | "Uruguaia" | "">("");
  const [largura, setLargura] = useState<412 | 538 | 646 | 772 | 880 | 1017 | "">("");
  const [qtdEspetos, setQtdEspetos] = useState<3 | 5 | 7 | 9 | 11 | 13 | 15 | "">("");
  const [layoutEspetos, setLayoutEspetos] = useState<"total" | "lateral" | "">("");
  
  const [desconto, setDesconto] = useState(0);
  const [extensaoLateral, setExtensaoLateral] = useState<number | "">("");
  const [extensaoSuperior, setExtensaoSuperior] = useState<number | "">("");
  const [frete, setFrete] = useState<number | "">("");
  const [instalacao, setInstalacao] = useState<number | "">("");

  // States Manual
  const [sistemaEspeto, setSistemaEspeto] = useState<"Sextavado" | "Triangular" | "">("");
  const [grelhaModoManual, setGrelhaModoManual] = useState<"Acoplada" | "Lateral" | "">("");
  const [grelhaAcopladaManual, setGrelhaAcopladaManual] = useState<number | "">("");

  const tabelaGrelha = sistema === "Smart" ? grelhasCompraSmart : grelhasCompraManivela;


  const itens = useMemo(() => {
    const lista: any[] = [];
    if (!sistema) return lista;

    // ==========================================
    // LÓGICA SMART / MANIVELA
    // ==========================================
    if (sistema !== "Manual") {
      if (!tipoGrelha || !largura || !qtdEspetos || !layoutEspetos) return lista;

      const larguraBase = largura ? chapaMinimaBase[largura] : 0;
      const larguraEspetos = chapaMinimaEspetos[qtdEspetos] || 0;
      const extLat = Number(extensaoLateral) || 0;
      const larguraTotalMaquina = (layoutEspetos === "lateral" ? larguraBase + larguraEspetos : larguraBase) + extLat;

      const alturaBase = ALTURA_SMART_MANIVELA;
      const extSup = Number(extensaoSuperior) || 0;
      const limiteExtensao = Math.max(ALTURA_MAXIMA_MAQUINA - alturaBase, 0);
      const extSupLimitada = Math.min(extSup, limiteExtensao);
      const alturaFinal = alturaBase + extSupLimitada;

      lista.push(
        { nome: `KAFER ${sistema} – Grelha ${tipoGrelha} ${largura} × ${PROFUNDIDADE_GRELHA} mm`, valor: venda(tabelaGrelha[tipoGrelha][largura]) },
        { nome: `Espetos (${qtdEspetos}) – ${layoutEspetos === "total" ? "Total" : "Lateral"}`, valor: venda(espetosCompraSmartManivela[qtdEspetos][layoutEspetos]) },
        { nome: `Grelha de descanso ${largura / 2} × ${PROFUNDIDADE_GRELHA / 2} mm`, valor: venda(descansoCompraSmartManivela[tipoGrelha][largura]) },
        { nome: "Fechamento lateral", valor: FECHAMENTO_LATERAL }
      );

      if (extLat > 0)
        lista.push({ nome: `Extensão lateral (${extLat} mm)`, valor: venda(extLat * PRECO_CHAPA_LATERAL_MM) });

      if (extSupLimitada > 0)
        lista.push({ nome: `Extensão superior (${extSupLimitada} mm)`, valor: venda(extSupLimitada * PRECO_CHAPA_SUPERIOR_MM) });
      
      // === CORREÇÃO AQUI ===
      // Usando as variáveis calculadas neste bloco (larguraTotalMaquina e alturaFinal)
      lista.push({
        nome: `DIMENSÕES DO EQUIPAMENTO\n• Largura total: ${larguraTotalMaquina} mm\n• Altura: ${alturaFinal} mm\n• Profundidade: ${PROFUNDIDADE_MAQUINA} mm`,
        informativo: true
      });
    } 
    
    // ==========================================
    // LÓGICA MANUAL
    // ==========================================
    else {
      // Verifica se temos os dados básicos para calcular
      if (!sistemaEspeto || !qtdEspetos) return lista;

      // Descobre a faixa automaticamente
      const dadosFaixa = maquinaManualTabela[sistemaEspeto]?.[qtdEspetos];
      const faixaAutomatica = dadosFaixa ? Object.keys(dadosFaixa)[0] : ""; // Pega a primeira chave disponível (ex: "330-415")
      
      const alturaBaseManual = ALTURA_MANUAL;
      const extSupManual = Number(extensaoSuperior) || 0;
      const limiteExtensaoManual = Math.max(ALTURA_MAXIMA_MAQUINA - alturaBaseManual, 0);
      const extSupLimitadaManual = Math.min(extSupManual, limiteExtensaoManual);
      const alturaFinalManual = alturaBaseManual + extSupLimitadaManual;
      const extLat = Number(extensaoLateral) || 0;

      // Cálculo da Largura Manual: Maior número da faixa + Extensão Lateral
      let larguraManualBase = 0;
      try {
        if (faixaAutomatica) {
           // Exemplo: "330-415" -> split -> ["330", "415"] -> pega 415
           const partes = faixaAutomatica.split("-");
           if (partes.length === 2) {
             larguraManualBase = parseInt(partes[1].trim());
           }
        }
      } catch (e) {
        larguraManualBase = 0;
      }
      const larguraTotalManual = larguraManualBase + extLat;

      // 1. Máquina Base
      // Usa a faixa automática para buscar o preço
      const valorBaseRaw = dadosFaixa ? dadosFaixa[faixaAutomatica] : 0;
      
      lista.push({
        nome: `Máquina KAFER Manual ${sistemaEspeto} – ${qtdEspetos} espetos (${faixaAutomatica} mm)`,
        valor: venda(valorBaseRaw) 
      });

      // 2. Grelha
      if (tipoGrelha && grelhaModoManual && grelhaAcopladaManual) {
        let valorGrelhaRaw = 0;
        if (grelhaModoManual === "Acoplada") {
          valorGrelhaRaw = grelhasAcopladaCompraManual[tipoGrelha]?.[grelhaAcopladaManual as any] || 0;
          lista.push({ nome: `Grelha ${tipoGrelha} Acoplada ${grelhaAcopladaManual} mm`, valor: venda(valorGrelhaRaw) });
        } else {
          valorGrelhaRaw = grelhasLateraisCompraManual[tipoGrelha]?.[grelhaAcopladaManual as any] || 0;
          lista.push({ nome: `Grelha ${tipoGrelha} Lateral ${grelhaAcopladaManual} mm`, valor: venda(valorGrelhaRaw) });
        }
      }

      // 3. Espetos
      const valorEspetosRaw = qtdEspetos * precoEspeto[sistemaEspeto];
      lista.push({ nome: `Espetos (${qtdEspetos})`, valor: venda(valorEspetosRaw) });

      // 4. Garfos
      function distribuicaoGarfos(furos: number) {
        if (furos === 3) return { g1: 1, g2: 1, g4: 1 };
        if (furos === 5) return { g1: 2, g2: 2, g4: 1 };
        if (furos === 7) return { g1: 3, g2: 3, g4: 1 };
        if (furos === 9) return { g1: 4, g2: 4, g4: 1 };
        return { g1: 0, g2: 0, g4: 0 };
      }

      const dist = distribuicaoGarfos(qtdEspetos);
      const valorGarfosRaw =
        dist.g1 * tabelaGarfo[sistemaEspeto][1] +
        dist.g2 * tabelaGarfo[sistemaEspeto][2] +
        dist.g4 * tabelaGarfo[sistemaEspeto][4];

      lista.push({ nome: `Garfos (1p:${dist.g1} | 2p:${dist.g2} | 4p:${dist.g4})`, valor: venda(valorGarfosRaw) });

      // 5. Fechamento Lateral (FIXO 323)
      lista.push({ nome: "Fechamento lateral", valor: FECHAMENTO_LATERAL });

      // Extensões
      if (extLat > 0)
        lista.push({ nome: `Extensão lateral (${extLat} mm)`, valor: venda(extLat * PRECO_CHAPA_LATERAL_MM) });

      if (extSupLimitadaManual > 0)
        lista.push({ nome: `Extensão superior (${extSupLimitadaManual} mm)`, valor: venda(extSupLimitadaManual * PRECO_CHAPA_SUPERIOR_MM) });

      // 6. Dimensões
      lista.push({
        nome: `DIMENSÕES DO EQUIPAMENTO\n• Largura total: ${larguraTotalManual} mm\n• Altura: ${alturaFinalManual} mm\n• Profundidade: ${PROFUNDIDADE_MAQUINA} mm`,
        valor: 0
      });
    }

    // Serviços Comuns
    if (Number(frete) > 0) lista.push({ nome: "Frete", valor: Number(frete) });
    if (Number(instalacao) > 0) lista.push({ nome: "Instalação", valor: Number(instalacao) });

    return lista;
  }, [
    sistema,
    tipoGrelha,
    largura,
    qtdEspetos,
    layoutEspetos,
    grelhaAcopladaManual,
    extensaoLateral,
    extensaoSuperior,
    frete,
    instalacao,
    sistemaEspeto,
    grelhaModoManual
  ]);

  const subtotal = itens.reduce((s, i: any) => s + (i.valor || 0), 0);
  const valorFinal = subtotal * (1 - desconto / 100);

  function resetar() {
    setSistema("");
    setTipoGrelha("");
    setLargura("");
    setQtdEspetos("");
    setLayoutEspetos("");
    setDesconto(0);
    setExtensaoLateral("");
    setExtensaoSuperior("");
    setGrelhaAcopladaManual("");
    setFrete("");
    setInstalacao("");
    setSistemaEspeto("");
    setGrelhaModoManual("");
  }

  function exportarPDF() {
  const doc = new jsPDF("p", "mm", "a4");
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margem = 20;
  const headerHeight = 32;
  let y = headerHeight + 10;

  // FUNÇÃO PARA QUEBRAR TEXTO AUTOMATICAMENTE
  const textoQuebrado = (texto: string, tamanho = 170) =>
    doc.splitTextToSize(texto, tamanho);

  // ================= HEADER =================
  doc.setFillColor(0, 0, 0);
  doc.rect(0, 0, pageWidth, headerHeight, "F");

  try {
    const logoProps = doc.getImageProperties(logo);
    const logoHeight = 22;
    const logoWidth = (logoProps.width * logoHeight) / logoProps.height;
    const logoX = (pageWidth - logoWidth) / 2;
    const logoY = (headerHeight - logoHeight) / 2;
    doc.addImage(logo, "PNG", logoX, logoY, logoWidth, logoHeight);
  } catch {
    console.warn("Logo não carregada");
  }

  // ================= TÍTULO =================
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text("ORÇAMENTO COMERCIAL", pageWidth / 2, y, { align: "center" });

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text(`Data: ${new Date().toLocaleDateString("pt-BR")}`, 190, y, { align: "right" });

  y += 7;
  doc.line(margem, y, 190, y);
  y += 6;

  // ================= DESCRIÇÃO KAFER =================
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("DESCRIÇÃO DO EQUIPAMENTO KAFER", margem, y);
  y += 6;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);

  const descricao = `As Churrasqueiras Kafer foram desenvolvidas para quem busca desempenho profissional, durabilidade e sofisticação em áreas gourmet residenciais de alto padrão.

Com estrutura reforçada em aço inox, oferecem alta resistência ao calor, excelente estabilidade e longa vida útil. Seu projeto prioriza a retenção e distribuição uniforme do calor, garantindo carnes mais suculentas, preparo homogêneo e maior controle do ponto.

Os modelos da linha podem contar com regulagens de altura, sistemas manuais ou motorizados e espetos rotativos, proporcionando praticidade, precisão no preparo e uma experiência superior ao assar.

Além da performance, a Kafer entrega acabamento premium, fácil higienização e design moderno, integrando-se perfeitamente a ambientes gourmet sofisticados.

Kafer é robustez, eficiência térmica e padrão elevado de churrasqueira.`;

  doc.text(textoQuebrado(descricao), margem, y);
  y += 50;
 // ================= LINHA =================
  y += 4;
  doc.line(margem, y, 190, y);
  y += 10;


  // ================= ITENS =================
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("COMPOSIÇÃO DO EQUIPAMENTO", margem, y);
  y += 6;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);

  itens.forEach((item: any) => {
    if (!item.valor || item.nome.includes("DIMENSÕES")) return;

    doc.text(item.nome, margem, y);
    doc.text(BRL.format(item.valor), 190, y, { align: "right" });
    y += 6;
  });

  // ================= DIMENSÕES =================
  const itemDim = itens.find((i: any) => i.nome.includes("DIMENSÕES"));
  if (itemDim) {
    y += 4;
    doc.setFont("helvetica", "bold");
    doc.text("DIMENSÕES", margem, y);
    y += 6;

    doc.setFont("helvetica", "normal");
    const linhasDim = itemDim.nome.split("\n").slice(1);
    linhasDim.forEach((l: string) => {
      doc.text(l.replace("• ", ""), margem + 4, y);
      y += 5;
    });
  }

  // ================= LINHA =================
  y += 4;
  doc.line(margem, y, 190, y);
  y += 8;

  // ================= VALOR TOTAL =================
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text("VALOR TOTAL DO ORÇAMENTO", margem, y);

  y += 8;
  doc.setFontSize(22);
  doc.text(BRL.format(valorFinal), 190, y, { align: "right" });

  y += 5;

  // ================= CONDIÇÕES =================
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.text("CONDIÇÕES DE FORNECIMENTO", margem, y);
  y += 6;

  doc.setFont("helvetica", "normal");
const condicoes = [
  "• Prazo de entrega: até 30 dias úteis conforme as condições comerciais.",
  "• Instalação realizada pela equipe técnica especializada da CLASSIC GRILL",
  "• Frete incluso até o local da obra",
  "• Não fazem parte deste orçamento serviços de alvenaria, marmoraria, marcenaria,",
  "gesso, instalações elétricas, hidráulicas, gás, exaustão, furação de laje,",
  "instalação de calhas ou quaisquer adequações estruturais no local.",
  "",
  "Condições comerciais:",
  "• 5% de desconto para pagamento à vista",
  "• Condição padrão: 50% de entrada para início da produção, + 50% antes do embarque",
  "  com o equipamento embalado e pronto para envio",
  "• Outras condições de pagamento podem ser analisadas e ajustadas com o vendedor",
  "",
  ];



  doc.text(condicoes, margem, y);

  // ================= RODAPÉ =================
  doc.setFontSize(11);
  doc.text(
    "CLASSIC GRILL Equipamentos Gourmet Profissionais  |  (18) 99718-6537  |  (18) 98115-6070",
    pageWidth / 2,
    pageHeight - 10,
    { align: "center" }
  );

  doc.save("orcamento-kafer.pdf");
}


  return (
    <div className="container">
      <h1>Calculadora KAFER - CLASSIC GRILL</h1>

      <div className="grid">
        <div className="card">
          <h2>Configuração</h2>

          <div className="form-row">
            <div className="form-group">
              <label>Sistema</label>
              <select value={sistema} onChange={e => setSistema(e.target.value as any)}>
                <option value="">Selecione</option>
                <option value="Smart">Smart (Motor)</option>
                <option value="Manivela">Manivela</option>
                <option value="Manual">Manual</option>
              </select>
            </div>

            <div className="form-group">
              <label>Tipo de grelha</label>
              <select value={tipoGrelha} onChange={e => setTipoGrelha(e.target.value as any)}>
                <option value="">Selecione</option>
                <option>Parrilla</option>
                <option>Uruguaia</option>
              </select>
            </div>

            {/* Smart / Manivela - Inputs Específicos */}
            {sistema !== "Manual" && (
              <>
                <div className="form-group">
                  <label>Largura (mm)</label>
                  <select value={largura} onChange={e => setLargura(e.target.value ? Number(e.target.value) as any : "")}>
                    <option value="">Selecione</option>
                    <option value="412">412</option>
                    <option value="538">538</option>
                    <option value="646">646</option>
                    <option value="772">772</option>
                    <option value="880">880</option>
                    <option value="1017">1017</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Disposição Espetos</label>
                  <select value={layoutEspetos} onChange={e => setLayoutEspetos(e.target.value as any)}>
                    <option value="">Selecione</option>
                    <option value="total">Total</option>
                    <option value="lateral">Lateral</option>
                  </select>
                </div>

                <div className="form-group">
                    <label>Qtd. Espetos</label>
                    <select value={qtdEspetos} onChange={e => setQtdEspetos(e.target.value ? Number(e.target.value) as any : "")}>
                        <option value="">Selecione</option>
                        <option value="3">3</option>
                        <option value="5">5</option>
                        <option value="7">7</option>
                        <option value="9">9</option>
                        <option value="11">11</option>
                        <option value="13">13</option>
                        <option value="15">15</option>
                    </select>
                </div>
              </>
            )}
          </div>

          {/* Manual - Inputs Específicos (ANTES das Extensões) */}
          {sistema === "Manual" && (
            <>
              <div className="form-row">
                <div className="form-group">
                    <label>Sistema do espeto</label>
                    <select value={sistemaEspeto} onChange={e => setSistemaEspeto(e.target.value as any)}>
                    <option value="">Selecione</option>
                    <option value="Sextavado">Sextavado</option>
                    <option value="Triangular">Triangular</option>
                    </select>
                </div>

                <div className="form-group">
                    <label>Furos da máquina</label>
                    <select value={qtdEspetos} onChange={e => setQtdEspetos(e.target.value ? Number(e.target.value) as any : "")}>
                    <option value="">Selecione</option>
                    <option value="3">3</option>
                    <option value="5">5</option>
                    <option value="7">7</option>
                    <option value="9">9</option>
                    <option value="11">11</option>
                    <option value="13">13</option>
                    </select>
                </div>

                <div className="form-group">
                    <label>Modo da Grelha</label>
                    <select value={grelhaModoManual} onChange={e => setGrelhaModoManual(e.target.value as any)}>
                    <option value="">Selecione</option>
                    <option value="Acoplada">Grelha Acoplada</option>
                    <option value="Lateral">Grelha Lateral</option>
                    </select>
                </div>
                
                {tipoGrelha && grelhaModoManual && (
                    <div className="form-group">
                    <label>Tamanho da grelha (mm)</label>
                    <select value={grelhaAcopladaManual} onChange={e => setGrelhaAcopladaManual(Number(e.target.value))}>
                        <option value="">Selecione</option>
                        {Object.keys(
                        grelhaModoManual === "Acoplada"
                            ? grelhasAcopladaCompraManual[tipoGrelha]
                            : grelhasLateraisCompraManual[tipoGrelha]
                        ).map(t => (
                        <option key={t} value={t}>{t} mm</option>
                        ))}
                    </select>
                    </div>
                )}
              </div>
            </>
          )}

          {/* Extensões e Serviços (AGORA NO FINAL) */}
          <div className="form-row">
            <div className="form-group full">
              <label>Extensão lateral (mm)</label>
              <input type="number" value={extensaoLateral} onChange={e => setExtensaoLateral(e.target.value === "" ? "" : Number(e.target.value))} />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group full">
              <label>Extensão superior (mm)</label>
              <input
                type="number"
                max={ALTURA_MAXIMA_MAQUINA - (sistema === "Manual" ? ALTURA_MANUAL : ALTURA_SMART_MANIVELA)}
                value={extensaoSuperior}
                onChange={e => setExtensaoSuperior(e.target.value === "" ? "" : Number(e.target.value))}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group full">
              <label>Frete (R$)</label>
              <input type="number" value={frete} onChange={e => setFrete(e.target.value === "" ? "" : Number(e.target.value))} />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group full">
              <label>Instalação (R$)</label>
              <input type="number" value={instalacao} onChange={e => setInstalacao(e.target.value === "" ? "" : Number(e.target.value))} />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group full">
              <label>Desconto (%)</label>
              <input type="number" value={desconto} onChange={e => setDesconto(Number(e.target.value))} />
            </div>
          </div>
        </div>

        <div className="card resumo">
          <h2>Resumo</h2>
          {itens.map((item: any, i: number) => (
            <div key={i} className="resume-item">
              <span style={{ whiteSpace: "pre-line" }}>{item.nome}</span>
              <span>{item.valor !== undefined ? BRL.format(item.valor) : ""}</span>
            </div>
          ))}
          <hr />
          <div className="total">{BRL.format(valorFinal)}</div>
          <button onClick={exportarPDF}>Exportar PDF</button>
          <button className="btn-reset" onClick={resetar}>Resetar</button>
        </div>
    </div>
    </div>
  );
}