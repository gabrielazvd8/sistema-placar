// ===== Configuração da API (MockAPI) =====
const API_BASE = "https://6a7f09ee3183f5fd884ac388.mockapi.io";
const ENDPOINT_TIMES = `${API_BASE}/times`;
const ENDPOINT_PARTIDAS = `${API_BASE}/Partidas`;

// Arrays em memória, sincronizados com a API a cada operação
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

// ===== Funções genéricas de acesso à API (GET, GET por id, POST, PUT, DELETE) =====
async function apiListar(endpoint) {
  const resposta = await fetch(endpoint);
  if (!resposta.ok) throw new Error(`Erro ao buscar dados (${resposta.status})`);
  return resposta.json();
}

async function apiBuscarPorId(endpoint, id) {
  const resposta = await fetch(`${endpoint}/${id}`);
  if (!resposta.ok) throw new Error(`Registro não encontrado (${resposta.status})`);
  return resposta.json();
}

async function apiCriar(endpoint, dados) {
  const resposta = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(dados),
  });
  if (!resposta.ok) throw new Error(`Erro ao criar registro (${resposta.status})`);
  return resposta.json();
}

async function apiAtualizar(endpoint, id, dados) {
  const resposta = await fetch(`${endpoint}/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(dados),
  });
  if (!resposta.ok) throw new Error(`Erro ao atualizar registro (${resposta.status})`);
  return resposta.json();
}

async function apiExcluir(endpoint, id) {
  const resposta = await fetch(`${endpoint}/${id}`, { method: "DELETE" });
  if (!resposta.ok) throw new Error(`Erro ao excluir registro (${resposta.status})`);
  return resposta.json();
}

// Recarrega os arrays locais a partir da API
async function carregarTimes() {
  try {
    times = await apiListar(ENDPOINT_TIMES);
  } catch (erro) {
    exibirMensagem(msgTime, "Não foi possível carregar os times do servidor.", "erro");
    times = [];
  }
}

async function carregarPartidas() {
  try {
    partidas = await apiListar(ENDPOINT_PARTIDAS);
  } catch (erro) {
    exibirMensagem(msgPartida, "Não foi possível carregar as partidas do servidor.", "erro");
    partidas = [];
  }
}

// ===== Funções auxiliares =====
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

// ===== Times: POST (cadastrar) =====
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

  try {
    await apiCriar(ENDPOINT_TIMES, novoTime);

    formTime.reset();
    corTimeInput.value = "#1e8e5a";
    exibirMensagem(msgTime, `Time "${nome}" cadastrado com sucesso!`, "sucesso");

    await carregarTimes();
    listarTimes();
    atualizarSelects();
    recalcularClassificacao();
  } catch (erro) {
    exibirMensagem(msgTime, "Erro ao cadastrar o time no servidor.", "erro");
  }
}

// ===== Times: GET por id + PUT (editar cor) =====
async function editarTime(id) {
  try {
    const time = await apiBuscarPorId(ENDPOINT_TIMES, id);
    const novaCor = prompt(`Nova cor para "${time.nome}" (ex: #1e8e5a):`, time.cor);
    if (!novaCor) return;

    await apiAtualizar(ENDPOINT_TIMES, id, { ...time, cor: novaCor });

    exibirMensagem(msgTime, `Cor de "${time.nome}" atualizada.`, "sucesso");
    await carregarTimes();
    listarTimes();
    atualizarSelects();
    recalcularClassificacao();
  } catch (erro) {
    exibirMensagem(msgTime, "Erro ao atualizar o time.", "erro");
  }
}

// ===== Times: DELETE =====
async function excluirTime(id) {
  const confirmou = confirm(
    "Excluir este time pode deixar partidas do histórico com dados incompletos. Deseja continuar?"
  );
  if (!confirmou) return;

  try {
    await apiExcluir(ENDPOINT_TIMES, id);

    exibirMensagem(msgTime, "Time excluído.", "sucesso");
    await carregarTimes();
    listarTimes();
    atualizarSelects();
    recalcularClassificacao();
  } catch (erro) {
    exibirMensagem(msgTime, "Erro ao excluir o time.", "erro");
  }
}

// ===== Times: renderização (GET já carregado em `times`) =====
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
      <div class="acoes-time">
        <button type="button" class="botao-editar-time" data-id="${time.id}">Editar cor</button>
        <button type="button" class="botao-excluir-time" data-id="${time.id}">Excluir</button>
      </div>
    `;

    listaTimes.appendChild(card);
  });

  listaTimes.querySelectorAll(".botao-editar-time").forEach((botao) => {
    botao.addEventListener("click", () => editarTime(botao.dataset.id));
  });
  listaTimes.querySelectorAll(".botao-excluir-time").forEach((botao) => {
    botao.addEventListener("click", () => excluirTime(botao.dataset.id));
  });
}

function atualizarSelects() {
  const opcaoPadrao = '<option value="">Selecione um time</option>';

  const opcoes = times
    .map((time) => `<option value="${time.id}">${time.nome} (${time.sigla})</option>`)
    .join("");

  selectMandante.innerHTML = opcaoPadrao + opcoes;
  selectVisitante.innerHTML = opcaoPadrao + opcoes;
}

// ===== Partidas: POST (registrar) =====
async function registrarPartida(evento) {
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
    idMandante,
    idVisitante,
    nomeMandante: mandante.nome,
    nomeVisitante: visitante.nome,
    golsMandante: numGolsMandante,
    golsVisitante: numGolsVisitante,
    data: new Date().toISOString(),
  };

  try {
    await apiCriar(ENDPOINT_PARTIDAS, novaPartida);

    formPartida.reset();
    exibirMensagem(
      msgPartida,
      `Partida registrada: ${mandante.nome} ${numGolsMandante} x ${numGolsVisitante} ${visitante.nome}`,
      "sucesso"
    );

    await carregarPartidas();
    recalcularClassificacao();
    renderizarHistorico();
  } catch (erro) {
    exibirMensagem(msgPartida, "Erro ao registrar a partida no servidor.", "erro");
  }
}

// ===== Partidas: GET por id + PUT (editar placar) =====
async function editarPartida(id) {
  try {
    const partida = await apiBuscarPorId(ENDPOINT_PARTIDAS, id);

    const novoGolsMandante = prompt(`Novo placar de ${partida.nomeMandante}:`, partida.golsMandante);
    if (novoGolsMandante === null) return;

    const novoGolsVisitante = prompt(`Novo placar de ${partida.nomeVisitante}:`, partida.golsVisitante);
    if (novoGolsVisitante === null) return;

    const numMandante = Number(novoGolsMandante);
    const numVisitante = Number(novoGolsVisitante);

    const golsInvalidos =
      !Number.isInteger(numMandante) ||
      !Number.isInteger(numVisitante) ||
      numMandante < 0 ||
      numVisitante < 0;

    if (golsInvalidos) {
      exibirMensagem(msgPartida, "Os gols devem ser números inteiros e não negativos.", "erro");
      return;
    }

    await apiAtualizar(ENDPOINT_PARTIDAS, id, {
      ...partida,
      golsMandante: numMandante,
      golsVisitante: numVisitante,
    });

    exibirMensagem(msgPartida, "Placar atualizado.", "sucesso");
    await carregarPartidas();
    recalcularClassificacao();
    renderizarHistorico();
  } catch (erro) {
    exibirMensagem(msgPartida, "Erro ao atualizar a partida.", "erro");
  }
}

// ===== Partidas: DELETE =====
async function excluirPartida(idPartida) {
  const confirmou = confirm("Tem certeza que deseja excluir esta partida? A classificação será recalculada.");
  if (!confirmou) return;

  try {
    await apiExcluir(ENDPOINT_PARTIDAS, idPartida);

    exibirMensagem(msgPartida, "Partida excluída.", "sucesso");
    await carregarPartidas();
    recalcularClassificacao();
    renderizarHistorico();
  } catch (erro) {
    exibirMensagem(msgPartida, "Erro ao excluir a partida.", "erro");
  }
}

// ===== Classificação (derivada localmente a partir de times + partidas já carregados) =====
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

function recalcularClassificacao() {
  zerarEstatisticas();
  partidas.forEach(atualizarEstatisticas);
  renderizarTabela();
}

function ordenarTabela(listaTimesParaOrdenar) {
  return [...listaTimesParaOrdenar].sort((a, b) => {
    if (b.pontos !== a.pontos) return b.pontos - a.pontos;
    if (b.saldo !== a.saldo) return b.saldo - a.saldo;
    if (b.golsPro !== a.golsPro) return b.golsPro - a.golsPro;
    return a.nome.localeCompare(b.nome, "pt-BR");
  });
}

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

// ===== Histórico (com editar e excluir) =====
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
      <span class="acoes-partida">
        <button type="button" class="botao-editar" data-id="${partida.id}">Editar placar</button>
        <button type="button" class="botao-excluir" data-id="${partida.id}">Excluir</button>
      </span>
    `;

    listaHistorico.appendChild(item);
  });

  listaHistorico.querySelectorAll(".botao-editar").forEach((botao) => {
    botao.addEventListener("click", () => editarPartida(botao.dataset.id));
  });
  listaHistorico.querySelectorAll(".botao-excluir").forEach((botao) => {
    botao.addEventListener("click", () => excluirPartida(botao.dataset.id));
  });
}

// ===== Limpar campeonato (DELETE em lote nos dois recursos) =====
async function limparCampeonato() {
  const confirmou = confirm(
    "Esta ação vai apagar TODOS os times e partidas cadastrados no servidor. Deseja continuar?"
  );
  if (!confirmou) return;

  try {
    await Promise.all(partidas.map((p) => apiExcluir(ENDPOINT_PARTIDAS, p.id)));
    await Promise.all(times.map((t) => apiExcluir(ENDPOINT_TIMES, t.id)));

    await carregarTimes();
    await carregarPartidas();
    listarTimes();
    atualizarSelects();
    recalcularClassificacao();
    renderizarHistorico();

    exibirMensagem(msgTime, "Campeonato reiniciado com sucesso.", "sucesso");
  } catch (erro) {
    exibirMensagem(msgTime, "Erro ao limpar o campeonato no servidor.", "erro");
  }
}

formTime.addEventListener("submit", cadastrarTime);
formPartida.addEventListener("submit", registrarPartida);
buscaTimeInput.addEventListener("input", renderizarTabela);
btnLimpar.addEventListener("click", limparCampeonato);

// força a sigla a ficar sempre em maiúsculas enquanto o usuário digita
siglaTimeInput.addEventListener("input", () => {
  siglaTimeInput.value = siglaTimeInput.value.toUpperCase();
});

// ===== Inicialização: GET dos dois recursos, depois renderiza tudo =====
async function iniciar() {
  await carregarTimes();
  await carregarPartidas();

  listarTimes();
  atualizarSelects();
  recalcularClassificacao();
  renderizarHistorico();
}

document.addEventListener("DOMContentLoaded", iniciar);