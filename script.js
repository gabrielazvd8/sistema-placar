// Criando arrays para armazenar os times e partidas
let times = []; 
let partidas = [];  

// Selecionando elementos do DOM
const formTime = document.getElementById("formTime");
const nomeTimeInput = document.getElementById("nomeTime");
const siglaTimeInput = document.getElementById("siglaTime");
const corTimeInput = document.getElementById("corTime");
const escudoTimeInput = document.getElementById("escudoTime");
const msgTime = document.getElementById("msgTime");
const listaTimes = document.getElementById("listaTimes");

const formPartida = document.getElementById("formPartida");
const selectMandante = document.getElementById("mandante");
const selectVisitante = document.getElementById("visitante");
const golsMandanteInput = document.getElementById("golsMandante");
const golsVisitanteInput = document.getElementById("golsVisitante");
const msgPartida = document.getElementById("msgPartida");

const listaHistorico = document.getElementById("listaHistorico");
const historicoVazio = document.getElementById("historicoVazio");

const corpoTabela = document.getElementById("corpoTabela");
const buscaTimeInput = document.getElementById("buscaTime");
const estatisticasGerais = document.getElementById("estatisticasGerais");
const statJogosHeader = document.getElementById("statJogos");

const btnLimpar = document.getElementById("btnLimpar");

//Funções que auxiliam na exibição de mensagens, geração de IDs, leitura de imagens e cadastro de times e partidas
function exibirMensagem(elemento, texto, tipo = "erro") {
  elemento.textContent = texto;
  elemento.className = `mensagem ${tipo}`;
  if (texto) {
    clearTimeout(elemento._timeout);
    elemento._timeout = setTimeout(() => {
      elemento.textContent = "";
      elemento.className = "mensagem";
    }, 4000);
  }
}

// Gera um ID único baseado no timestamp atual e um número aleatório gerado com auxilio de IA para garantir o aprendizado de padrões de geração de IDs únicos.
function gerarId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function lerImagemComoBase64(arquivo) {
  return new Promise((resolve, reject) => {
    if (!arquivo) {
      resolve(null);
      return;
    }
    const leitor = new FileReader();
    leitor.onload = () => resolve(leitor.result);
    leitor.onerror = () => reject(new Error("Não foi possível ler o escudo."));
    leitor.readAsDataURL(arquivo);
  });
}

// Função para cadastrar um novo time, validando os campos e verificando duplicidade de nome e sigla
async function cadastrarTime(evento) {
  evento.preventDefault();

  const nome = nomeTimeInput.value.trim();
  const sigla = siglaTimeInput.value.trim().toUpperCase();
  const cor = corTimeInput.value;
  const arquivoEscudo = escudoTimeInput.files[0] || null;

  if (!nome || !sigla) {
    exibirMensagem(msgTime, "Preencha o nome e a sigla do time.", "erro");
    return;
  }

  const nomeDuplicado = times.some((t) => t.nome.toLowerCase() === nome.toLowerCase());
  const siglaDuplicada = times.some((t) => t.sigla.toLowerCase() === sigla.toLowerCase());

  if (nomeDuplicado) {
    exibirMensagem(msgTime, `Já existe um time chamado "${nome}".`, "erro");
    return;
  }
  if (siglaDuplicada) {
    exibirMensagem(msgTime, `A sigla "${sigla}" já está em uso.`, "erro");
    return;
  }

  let escudo = null;
  try {
    escudo = await lerImagemComoBase64(arquivoEscudo);
  } catch (erro) {
    exibirMensagem(msgTime, erro.message, "erro");
    return;
  }

  const novoTime = {
    id: gerarId(),
    nome,
    sigla,
    cor,
    escudo,
    jogos: 0,
    vitorias: 0,
    empates: 0,
    derrotas: 0,
    golsPro: 0,
    golsContra: 0,
    saldo: 0,
    pontos: 0,
  };

  times.push(novoTime);

  formTime.reset();
  corTimeInput.value = "#1e8e5a"; 
  exibirMensagem(msgTime, `Time "${nome}" cadastrado com sucesso!`, "sucesso");

  listarTimes();
  atualizarSelects();
  renderizarTabela();
}

// Função para listar os times cadastrados, exibindo o escudo ou a sigla 
function listarTimes() {
  listaTimes.innerHTML = "";

  times.forEach((time) => {
    const card = document.createElement("div");
    card.className = "time-card";
    card.style.setProperty("--cor-time", time.cor);

    const escudoHtml = time.escudo
      ? `<img src="${time.escudo}" alt="Escudo do ${time.nome}" class="escudo">`
      : `<div class="escudo-fallback">${time.sigla}</div>`;

    card.innerHTML = `
      ${escudoHtml}
      <div class="info">
        <strong>${time.nome}</strong>
        <span>${time.sigla}</span>
      </div>
    `;

    listaTimes.appendChild(card);
  });
}

// Função para atualizar os selects de mandante e visitante com os times cadastrados
function atualizarSelects() {
  const opcaoPadrao = '<option value="">Selecione um time</option>';

  const opcoes = times
    .map((time) => `<option value="${time.id}">${time.nome} (${time.sigla})</option>`)
    .join("");

  selectMandante.innerHTML = opcaoPadrao + opcoes;
  selectVisitante.innerHTML = opcaoPadrao + opcoes;
}

// Função para registrar uma partida, validando os campos e atualizando a classificação
function registrarPartida(evento) {
  evento.preventDefault();

  const idMandante = selectMandante.value;
  const idVisitante = selectVisitante.value;
  const golsMandante = golsMandanteInput.value;
  const golsVisitante = golsVisitanteInput.value;

  if (!idMandante || !idVisitante) {
    exibirMensagem(msgPartida, "Selecione os dois times da partida.", "erro");
    return;
  }

  if (idMandante === idVisitante) {
    exibirMensagem(msgPartida, "Um time não pode jogar contra ele mesmo.", "erro");
    return;
  }

  if (golsMandante === "" || golsVisitante === "") {
    exibirMensagem(msgPartida, "Informe o placar de ambos os times.", "erro");
    return;
  }

  const numGolsMandante = Number(golsMandante);
  const numGolsVisitante = Number(golsVisitante);

  const golsInvalidos =
    !Number.isInteger(numGolsMandante) ||
    !Number.isInteger(numGolsVisitante) ||
    numGolsMandante < 0 ||
    numGolsVisitante < 0;

  if (golsInvalidos) {
    exibirMensagem(msgPartida, "Os gols devem ser números inteiros e não negativos.", "erro");
    return;
  }

  const mandante = times.find((t) => t.id === idMandante);
  const visitante = times.find((t) => t.id === idVisitante);

  const novaPartida = {
    id: gerarId(),
    idMandante,
    idVisitante,
    nomeMandante: mandante.nome,
    nomeVisitante: visitante.nome,
    golsMandante: numGolsMandante,
    golsVisitante: numGolsVisitante,
    data: new Date().toISOString(),
  };

  partidas.push(novaPartida);

  formPartida.reset();
  exibirMensagem(
    msgPartida,
    `Partida registrada: ${mandante.nome} ${numGolsMandante} x ${numGolsVisitante} ${visitante.nome}`,
    "sucesso"
  );

  recalcularClassificacao();
  renderizarHistorico();
}

// Função para zerar as estatísticas de todos os times antes de recalcular a classificação
function zerarEstatisticas() {
  times.forEach((time) => {
    time.jogos = 0;
    time.vitorias = 0;
    time.empates = 0;
    time.derrotas = 0;
    time.golsPro = 0;
    time.golsContra = 0;
    time.saldo = 0;
    time.pontos = 0;
  });
}

// Função para atualizar as estatísticas de um time com base em uma partida
function atualizarEstatisticas(partida) {
  const mandante = times.find((t) => t.id === partida.idMandante);
  const visitante = times.find((t) => t.id === partida.idVisitante);

  if (!mandante || !visitante) return; 

  mandante.jogos++;
  visitante.jogos++;

  mandante.golsPro += partida.golsMandante;
  mandante.golsContra += partida.golsVisitante;

  visitante.golsPro += partida.golsVisitante;
  visitante.golsContra += partida.golsMandante;

  if (partida.golsMandante > partida.golsVisitante) {
    mandante.vitorias++;
    mandante.pontos += 3;
    visitante.derrotas++;
  } else if (partida.golsMandante < partida.golsVisitante) {
    visitante.vitorias++;
    visitante.pontos += 3;
    mandante.derrotas++;
  } else {
    mandante.empates++;
    visitante.empates++;
    mandante.pontos += 1;
    visitante.pontos += 1;
  }

  mandante.saldo = mandante.golsPro - mandante.golsContra;
  visitante.saldo = visitante.golsPro - visitante.golsContra;
}

// Função para recalcular a classificação geral com base nas partidas registradas
function recalcularClassificacao() {
  zerarEstatisticas();
  partidas.forEach(atualizarEstatisticas);
  renderizarTabela();
}

// Função para ordenar a tabela de classificação com base nos critérios de pontos, saldo, gols pró e nome
function ordenarTabela(listaTimesParaOrdenar) {
  return [...listaTimesParaOrdenar].sort((a, b) => {
    if (b.pontos !== a.pontos) return b.pontos - a.pontos;
    if (b.saldo !== a.saldo) return b.saldo - a.saldo;
    if (b.golsPro !== a.golsPro) return b.golsPro - a.golsPro;
    return a.nome.localeCompare(b.nome, "pt-BR");
  });
}

// Função para renderizar a tabela de classificação, aplicando filtros de busca e exibindo estatísticas gerais
function renderizarTabela() {
  const termoBusca = buscaTimeInput.value.trim().toLowerCase();

  const timesOrdenados = ordenarTabela(times);
  const timesFiltrados = termoBusca
    ? timesOrdenados.filter((t) => t.nome.toLowerCase().includes(termoBusca))
    : timesOrdenados;

  corpoTabela.innerHTML = "";

  if (times.length === 0) {
    corpoTabela.innerHTML = `<tr><td colspan="10" style="padding:20px; opacity:0.6;">Cadastre times para iniciar a classificação.</td></tr>`;
    renderizarEstatisticasGerais();
    return;
  }

  timesFiltrados.forEach((time) => {

    const posicao = timesOrdenados.findIndex((t) => t.id === time.id) + 1;
    const linha = document.createElement("tr");

    if (posicao === 1) linha.classList.add("linha-lider");
    if (posicao === timesOrdenados.length && timesOrdenados.length > 1) {
      linha.classList.add("linha-lanterna");
    }

    const medalha = posicao === 1 ? '<span class="medalha">🥇</span>' : "";
    const lanterna =
      posicao === timesOrdenados.length && timesOrdenados.length > 1
        ? '<span class="medalha">🔴</span>'
        : "";

    linha.innerHTML = `
      <td>${posicao}</td>
      <td class="alinhar-esquerda">
        <span class="nome-time">
          <span class="bolinha-cor" style="background:${time.cor}"></span>
          ${time.nome} (${time.sigla})
          ${medalha}${lanterna}
        </span>
      </td>
      <td>${time.jogos}</td>
      <td>${time.vitorias}</td>
      <td>${time.empates}</td>
      <td>${time.derrotas}</td>
      <td>${time.golsPro}</td>
      <td>${time.golsContra}</td>
      <td>${time.saldo > 0 ? "+" : ""}${time.saldo}</td>
      <td><strong>${time.pontos}</strong></td>
    `;

    corpoTabela.appendChild(linha);
  });

  renderizarEstatisticasGerais();
}

// Função para renderizar as estatísticas gerais do campeonato, incluindo total de partidas, gols e média de gols por partida
function renderizarEstatisticasGerais() {
  const totalPartidas = partidas.length;
  const totalGols = partidas.reduce(
    (soma, p) => soma + p.golsMandante + p.golsVisitante,
    0
  );
  const mediaGols = totalPartidas > 0 ? (totalGols / totalPartidas).toFixed(2) : "0.00";

  statJogosHeader.textContent = totalPartidas;

  estatisticasGerais.innerHTML = `
    <div class="stat-card">
      <span class="valor">${times.length}</span>
      <span class="rotulo">Times cadastrados</span>
    </div>
    <div class="stat-card">
      <span class="valor">${totalPartidas}</span>
      <span class="rotulo">Partidas disputadas</span>
    </div>
    <div class="stat-card">
      <span class="valor">${totalGols}</span>
      <span class="rotulo">Gols marcados</span>
    </div>
    <div class="stat-card">
      <span class="valor">${mediaGols}</span>
      <span class="rotulo">Média de gols/partida</span>
    </div>
  `;
}

// Função para renderizar o histórico de partidas, exibindo a data e permitindo exclusão de partidas
function renderizarHistorico() {
  listaHistorico.innerHTML = "";

  if (partidas.length === 0) {
    historicoVazio.style.display = "block";
    return;
  }
  historicoVazio.style.display = "none";

  const partidasOrdenadas = [...partidas].sort(
    (a, b) => new Date(b.data) - new Date(a.data)
  );

  partidasOrdenadas.forEach((partida) => {
    const item = document.createElement("li");
    item.className = "historico-item";

    const dataFormatada = new Date(partida.data).toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });

    item.innerHTML = `
      <span class="placar-texto">
        ${partida.nomeMandante}
        <span class="gol-destaque">${partida.golsMandante}</span>
        ×
        <span class="gol-destaque">${partida.golsVisitante}</span>
        ${partida.nomeVisitante}
        <small style="opacity:0.5; margin-left:8px;">${dataFormatada}</small>
      </span>
      <button class="botao-excluir" data-id="${partida.id}">Excluir</button>
    `;

    listaHistorico.appendChild(item);
  });

  listaHistorico.querySelectorAll(".botao-excluir").forEach((botao) => {
    botao.addEventListener("click", () => excluirPartida(botao.dataset.id));
  });
}

// Função para excluir uma partida, confirmando a ação e recalculando a classificação
function excluirPartida(idPartida) {
  const confirmou = confirm("Tem certeza que deseja excluir esta partida? A classificação será recalculada.");
  if (!confirmou) return;

  partidas = partidas.filter((p) => p.id !== idPartida);

  recalcularClassificacao();
  renderizarHistorico();
}

// Função para limpar o campeonato, apagando todos os times e partidas cadastrados, com confirmação do usuário
function limparCampeonato() {
  const confirmou = confirm(
    "Esta ação vai apagar TODOS os times e partidas cadastrados. Deseja continuar?"
  );
  if (!confirmou) return;

  times = [];
  partidas = [];

  listarTimes();
  atualizarSelects();
  renderizarTabela();
  renderizarHistorico();

  exibirMensagem(msgTime, "Campeonato reiniciado com sucesso.", "sucesso");
}

formTime.addEventListener("submit", cadastrarTime);
formPartida.addEventListener("submit", registrarPartida);
buscaTimeInput.addEventListener("input", renderizarTabela);
btnLimpar.addEventListener("click", limparCampeonato);

// força a sigla a ficar sempre em maiúsculas enquanto o usuário digita
siglaTimeInput.addEventListener("input", () => {
  siglaTimeInput.value = siglaTimeInput.value.toUpperCase();
});

// Função de inicialização que lista os times, atualiza os selects e renderiza a tabela e o histórico
function iniciar() {
  listarTimes();
  atualizarSelects();
  renderizarTabela();
  renderizarHistorico();
}

document.addEventListener("DOMContentLoaded", iniciar);