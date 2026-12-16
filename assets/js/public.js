// Vitrine pública do RJ Terapia: lê somente anúncios publicados
// do Firestore (coleção "anuncios").

import { SITE_CONFIG } from "./site-config.js";
import { PRODUTOS_INICIAIS } from "./produtos-iniciais.js";
import { GRUPOS_OPCOES } from "./opcoes.js";
import { firebaseConfigurado, obterFirebase } from "./firebase-app.js";
import {
  aplicarNomeDoSite,
  compararOrdemPadrao,
  escaparHtml,
  formatarPreco,
  linkWhatsApp,
  normalizarTexto,
  timestampParaMs,
  urlImagemSegura,
} from "./utils.js";

aplicarNomeDoSite(SITE_CONFIG);

const elementos = {
  avisoConfiguracao: document.querySelector("#aviso-configuracao"),
  avisoErro: document.querySelector("#aviso-erro"),
  busca: document.querySelector("#busca"),
  filtroServico: document.querySelector("#filtro-servico"),
  ordenacao: document.querySelector("#ordenacao"),
  precoMin: document.querySelector("#preco-min"),
  precoMax: document.querySelector("#preco-max"),
  idadeMin: document.querySelector("#idade-min"),
  idadeMax: document.querySelector("#idade-max"),
  gruposFiltros: document.querySelector("#grupos-filtros"),
  chipsBairros: document.querySelector("#chips-bairros"),
  contagem: document.querySelector("#contagem-resultados"),
  grade: document.querySelector("#grade-produtos"),
  carregando: document.querySelector("#estado-carregando"),
  vazio: document.querySelector("#estado-vazio"),
  semResultado: document.querySelector("#estado-sem-resultado"),
  limparFiltros: document.querySelector("#botao-limpar-filtros"),
  modal: document.querySelector("#modal-produto"),
  modalFechar: document.querySelector("#modal-fechar"),
  modalVoltar: document.querySelector("#modal-voltar"),
  modalImagem: document.querySelector("#modal-imagem"),
  modalServico: document.querySelector("#modal-servico"),
  modalNome: document.querySelector("#modal-nome"),
  modalSelos: document.querySelector("#modal-selos"),
  modalInfo: document.querySelector("#modal-info"),
  modalPrecos: document.querySelector("#modal-precos"),
  modalDescricao: document.querySelector("#modal-descricao"),
  modalTags: document.querySelector("#modal-tags"),
  modalWhatsapp: document.querySelector("#modal-whatsapp"),
};

let todosAnuncios = [];
const opcoesSelecionadas = new Set();
let precoTocado = false, idadeTocada = false;
elementos.precoMin?.addEventListener("change", () => { precoTocado = true; });
elementos.idadeMin?.addEventListener("change", () => { idadeTocada = true; });
if (elementos.gruposFiltros) {
  elementos.gruposFiltros.innerHTML = GRUPOS_OPCOES.map((grupo) => `
    <div class="grupo-filtro"><h3>${escaparHtml(grupo.titulo)}</h3>
      <div class="opcoes-lista">${grupo.opcoes.map((opcao) =>
        `<button type="button" class="filtro-chip" data-opcao="${escaparHtml(opcao)}" aria-pressed="false">${escaparHtml(opcao)}</button>`).join("")}
      </div></div>`).join("");
  elementos.gruposFiltros.addEventListener("click", (evento) => {
    const chip = evento.target.closest("[data-opcao]");
    if (!chip) return;
    const opcao = chip.dataset.opcao;
    if (opcoesSelecionadas.has(opcao)) opcoesSelecionadas.delete(opcao);
    else opcoesSelecionadas.add(opcao);
    chip.classList.toggle("ativo", opcoesSelecionadas.has(opcao));
    chip.setAttribute("aria-pressed", String(opcoesSelecionadas.has(opcao)));
    renderizar();
  });
}
const configurado = firebaseConfigurado();

function mostrarErro(mensagem) {
  elementos.avisoErro.textContent = mensagem;
  elementos.avisoErro.classList.remove("oculto");
}

function localizacao(anuncio) {
  return [anuncio.bairro, anuncio.cidade].filter(Boolean).join(" · ");
}

function precoHtml(anuncio) {
  if (anuncio.preco === null || anuncio.preco === undefined || anuncio.preco === "") {
    return '<span class="preco-a-partir">Preço sob consulta</span>';
  }
  return `<span class="preco-a-partir">A partir de</span><span class="preco">${escaparHtml(formatarPreco(anuncio.preco))}</span>`;
}

function selosHtml(anuncio) {
  const selos = [];
  if (anuncio.destaque) selos.push('<span class="selo">★ Destaque</span>');
  if (anuncio.verificado) selos.push('<span class="selo selo-verificado">✓ Verificado</span>');
  return selos.length ? `<div class="selos">${selos.join("")}</div>` : "";
}

function tagsHtml(anuncio, limite = 4) {
  const tags = Array.isArray(anuncio.tags) ? anuncio.tags.filter(Boolean) : [];
  if (!tags.length) return "";
  return `<div class="chips">${tags
    .slice(0, limite)
    .map((tag) => `<span class="chip">${escaparHtml(tag)}</span>`)
    .join("")}</div>`;
}

function cartaoHtml(anuncio) {
  const imagem = urlImagemSegura(anuncio.imagemUrl);
  const imagemHtml = imagem
    ? `<img src="${escaparHtml(imagem)}" alt="Foto de ${escaparHtml(anuncio.nome)}" loading="lazy">`
    : '<div class="cartao-sem-imagem" aria-hidden="true">🌿</div>';

  const whatsapp = linkWhatsApp(anuncio.whatsapp);
  const botaoWhatsapp = whatsapp
    ? `<a class="botao botao-whatsapp cartao-whatsapp" href="${escaparHtml(whatsapp)}"
         target="_blank" rel="noopener noreferrer"
         aria-label="Chamar ${escaparHtml(anuncio.nome)} no WhatsApp">💬 WhatsApp</a>`
    : "";

  // O cartão inteiro abre os detalhes; o botão de WhatsApp é um link
  // separado, por isso o cartão é um article clicável com botão interno
  // de detalhes (evita link dentro de botão, que é HTML inválido).
  return `
    <article class="cartao-produto" data-anuncio-id="${escaparHtml(anuncio.id)}">
      <div class="cartao-imagem">
        ${imagemHtml}
        ${selosHtml(anuncio)}
      </div>
      <div class="cartao-corpo">
        <span class="cartao-categoria">${escaparHtml(anuncio.servico || "Terapia")}</span>
        <span class="cartao-nome">${escaparHtml(anuncio.nome)}</span>
        <span class="cartao-localizacao">📍 ${escaparHtml(localizacao(anuncio))}</span>
        <span class="cartao-descricao">${escaparHtml(anuncio.descricaoCurta || "")}</span>
        ${tagsHtml(anuncio)}
        <span class="cartao-rodape">
          <span>${precoHtml(anuncio)}</span>
          ${botaoWhatsapp}
        </span>
        <button type="button" class="botao botao-secundario botao-pequeno" data-detalhes
          aria-label="Ver detalhes de ${escaparHtml(anuncio.nome)}">Ver detalhes</button>
      </div>
    </article>`;
}

function precoParaOrdenar(anuncio, crescente) {
  const preco = Number(anuncio.preco);
  if (anuncio.preco === null || anuncio.preco === undefined || !Number.isFinite(preco)) {
    return crescente ? Infinity : -Infinity; // sem preço vai para o fim
  }
  return preco;
}

// Um anúncio pode ter várias categorias separadas por vírgula no campo
// "Tipo de serviço" (ex.: "Massagem Relaxante, Shiatsu"). Cada uma vira
// uma opção própria no filtro da vitrine.
function categoriasDoAnuncio(anuncio) {
  return String(anuncio.servico || "")
    .split(",")
    .map((c) => c.trim())
    .filter(Boolean);
}

function anunciosFiltrados() {
  const termo = normalizarTexto(elementos.busca.value);
  const servico = elementos.filtroServico.value;

  const lista = todosAnuncios.filter((anuncio) => {
    if (servico && !categoriasDoAnuncio(anuncio).includes(servico)) return false;
    const opcoesAnuncio = Array.isArray(anuncio.opcoes) ? anuncio.opcoes : [];
    for (const opcao of opcoesSelecionadas) if (!opcoesAnuncio.includes(opcao)) return false;
    const precoMin = precoTocado ? Number(elementos.precoMin?.value) : 0, precoMax = Number(elementos.precoMax?.value);
    if (precoMin && !(anuncio.preco != null && Number(anuncio.preco) <= precoMin)) return false;
    if (precoMax && !(Number(anuncio.preco) <= precoMax && anuncio.preco != null)) return false;
    const idadeMin = idadeTocada ? Number(elementos.idadeMin?.value) : 0, idadeMax = Number(elementos.idadeMax?.value);
    if (idadeMin && !(anuncio.idade != null && Number(anuncio.idade) <= idadeMin)) return false;
    if (idadeMax && !(Number(anuncio.idade) <= idadeMax && anuncio.idade != null)) return false;
    if (!termo) return true;
    const texto = normalizarTexto(
      [
        anuncio.nome,
        anuncio.servico,
        anuncio.bairro,
        anuncio.cidade,
        anuncio.descricaoCurta,
        anuncio.descricaoCompleta,
        ...(Array.isArray(anuncio.tags) ? anuncio.tags : []),
      ].join(" ")
    );
    return termo.split(/\s+/).every((palavra) => texto.includes(palavra));
  });

  switch (elementos.ordenacao.value) {
    case "recentes":
      lista.sort((a, b) => timestampParaMs(b.criadoEm) - timestampParaMs(a.criadoEm));
      break;
    case "menor-preco":
      lista.sort((a, b) => precoParaOrdenar(a, true) - precoParaOrdenar(b, true));
      break;
    case "maior-preco":
      lista.sort((a, b) => precoParaOrdenar(b, false) - precoParaOrdenar(a, false));
      break;
    case "nome":
      lista.sort((a, b) => String(a.nome).localeCompare(String(b.nome), "pt-BR"));
      break;
    default:
      lista.sort((a, b) => {
        if (Boolean(a.destaque) !== Boolean(b.destaque)) return a.destaque ? -1 : 1;
        if (Boolean(a.verificado) !== Boolean(b.verificado)) return a.verificado ? -1 : 1;
        return compararOrdemPadrao(a, b);
      });
  }
  return lista;
}

// Chips de bairros com contagem de anúncios (só bairros com oferta).
function atualizarBairros() {
  if (!elementos.chipsBairros) return;
  const contagem = new Map();
  for (const a of todosAnuncios) {
    const bairro = String(a.bairro || "").trim();
    if (bairro) contagem.set(bairro, (contagem.get(bairro) || 0) + 1);
  }
  const bairros = [...contagem.entries()].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0], "pt-BR"));
  elementos.chipsBairros.innerHTML = bairros.length
    ? '<span class="chips-bairros-titulo">📍 Bairros:</span>' + bairros.map(([b, n]) =>
        `<button type="button" class="filtro-chip" data-bairro="${escaparHtml(b)}">${escaparHtml(b)} (${n})</button>`).join("")
    : "";
}
elementos.chipsBairros?.addEventListener("click", (evento) => {
  const chip = evento.target.closest("[data-bairro]");
  if (!chip) return;
  elementos.busca.value = chip.dataset.bairro;
  renderizar();
  document.querySelector("#grade-produtos")?.scrollIntoView({ behavior: "smooth", block: "start" });
});

function atualizarServicos() {
  const selecionado = elementos.filtroServico.value;
  const servicos = [...new Set(todosAnuncios.flatMap(categoriasDoAnuncio))].sort(
    (a, b) => a.localeCompare(b, "pt-BR")
  );
  elementos.filtroServico.innerHTML =
    '<option value="">Todos os serviços</option>' +
    servicos
      .map((s) => `<option value="${escaparHtml(s)}">${escaparHtml(s)}</option>`)
      .join("");
  if (servicos.includes(selecionado)) elementos.filtroServico.value = selecionado;
}

function renderizar() {
  elementos.carregando.classList.add("oculto");

  // Sem Firebase: renderiza a prévia com os 10 serviços iniciais
  // (todosAnuncios é preenchido com o seed em iniciar()).

  const lista = anunciosFiltrados();
  elementos.grade.innerHTML = lista.map(cartaoHtml).join("");

  const filtrando = elementos.busca.value.trim() !== "" || elementos.filtroServico.value !== "";
  elementos.vazio.classList.toggle("oculto", todosAnuncios.length !== 0);
  elementos.semResultado.classList.toggle(
    "oculto",
    !(todosAnuncios.length > 0 && lista.length === 0)
  );

  if (todosAnuncios.length === 0) {
    elementos.contagem.textContent = "";
  } else if (lista.length === 1) {
    elementos.contagem.textContent = filtrando
      ? "1 profissional encontrado."
      : "1 profissional anunciado.";
  } else {
    elementos.contagem.textContent = filtrando
      ? `${lista.length} profissionais encontrados.`
      : `${lista.length} profissionais anunciados.`;
  }
}

function abrirDetalhe(anuncio) {
  const imagem = urlImagemSegura(anuncio.imagemUrl);
  elementos.modalImagem.innerHTML = imagem
    ? `<img src="${escaparHtml(imagem)}" alt="Foto de ${escaparHtml(anuncio.nome)}">`
    : '<div class="cartao-sem-imagem" aria-hidden="true">🌿</div>';

  elementos.modalServico.textContent = anuncio.servico || "Terapia";
  elementos.modalNome.textContent = anuncio.nome || "";

  const etiquetas = [];
  if (anuncio.destaque) etiquetas.push('<span class="etiqueta etiqueta-destaque">★ Destaque</span>');
  if (anuncio.verificado) etiquetas.push('<span class="etiqueta etiqueta-verificado">✓ Verificado</span>');
  elementos.modalSelos.innerHTML = etiquetas.join("");

  const infos = [`<span>📍 <strong>${escaparHtml(localizacao(anuncio))}</strong></span>`];
  if (anuncio.duracao) {
    infos.push(`<span>⏱️ Duração: <strong>${escaparHtml(anuncio.duracao)}</strong></span>`);
  }
  if (anuncio.horario) {
    infos.push(`<span>🕐 Atendimento: <strong>${escaparHtml(anuncio.horario)}</strong></span>`);
  }
  elementos.modalInfo.innerHTML = infos.join("");

  elementos.modalPrecos.innerHTML = precoHtml(anuncio);
  elementos.modalDescricao.textContent =
    anuncio.descricaoCompleta || anuncio.descricaoCurta || "Sem descrição detalhada.";
  elementos.modalTags.innerHTML = tagsHtml({ tags: [...(anuncio.tags || []), ...(anuncio.opcoes || [])] }, 40).replace(
    'class="chips"',
    'class="chips" style="margin-top:.75rem"'
  );

  const whatsapp = linkWhatsApp(anuncio.whatsapp);
  if (whatsapp) {
    elementos.modalWhatsapp.href = whatsapp;
    elementos.modalWhatsapp.textContent = `💬 ${SITE_CONFIG.textoBotaoExterno}`;
    elementos.modalWhatsapp.classList.remove("oculto");
  } else {
    elementos.modalWhatsapp.classList.add("oculto");
    elementos.modalWhatsapp.removeAttribute("href");
  }

  if (typeof elementos.modal.showModal === "function") {
    elementos.modal.showModal();
  } else {
    elementos.modal.setAttribute("open", "");
  }
}

elementos.grade.addEventListener("click", (evento) => {
  if (evento.target.closest("a")) return; // botão WhatsApp segue o link
  const cartao = evento.target.closest("[data-anuncio-id]");
  if (!cartao) return;
  const anuncio = todosAnuncios.find((a) => a.id === cartao.dataset.anuncioId);
  if (anuncio) abrirDetalhe(anuncio);
});

elementos.modalFechar.addEventListener("click", () => elementos.modal.close());
elementos.modalVoltar.addEventListener("click", () => elementos.modal.close());
elementos.modal.addEventListener("click", (evento) => {
  const caixa = elementos.modal.getBoundingClientRect();
  const dentro =
    evento.clientX >= caixa.left &&
    evento.clientX <= caixa.right &&
    evento.clientY >= caixa.top &&
    evento.clientY <= caixa.bottom;
  if (!dentro) elementos.modal.close();
});

for (const controle of [elementos.busca, elementos.filtroServico, elementos.ordenacao, elementos.precoMin, elementos.precoMax, elementos.idadeMin, elementos.idadeMax].filter(Boolean)) {
  controle.addEventListener("input", renderizar);
  controle.addEventListener("change", renderizar);
}

elementos.limparFiltros.addEventListener("click", () => {
  elementos.busca.value = "";
  elementos.filtroServico.value = "";
  opcoesSelecionadas.clear();
  document.querySelectorAll(".filtro-chip.ativo").forEach((c) => { c.classList.remove("ativo"); c.setAttribute("aria-pressed", "false"); });
  precoTocado = false; idadeTocada = false; if (elementos.precoMin) elementos.precoMin.selectedIndex = 0; if (elementos.idadeMin) elementos.idadeMin.selectedIndex = 0;
  renderizar();
  elementos.busca.focus();
});

async function iniciar() {
  if (!configurado) {
    // Prévia honesta: mostra os 10 serviços iniciais do catálogo,
    // ainda NÃO salvos em banco nenhum (aviso na página).
    elementos.avisoConfiguracao.classList.remove("oculto");
    todosAnuncios = PRODUTOS_INICIAIS.filter((item) => item.publicado);
    atualizarServicos();
        atualizarBairros();
    renderizar();
    return;
  }

  elementos.carregando.classList.remove("oculto");
  try {
    const { db, firestoreMod } = await obterFirebase();
    const { collection, query, where, onSnapshot } = firestoreMod;

    // A vitrine pede somente anúncios publicados — as regras do
    // Firestore (firestore.rules) garantem isso também no servidor.
    const consulta = query(collection(db, "anuncios"), where("publicado", "==", true));

    onSnapshot(
      consulta,
      (snapshot) => {
        todosAnuncios = snapshot.docs.map((documento) => ({
          id: documento.id,
          ...documento.data(),
        }));
        atualizarServicos();
        atualizarBairros();
        renderizar();
      },
      (erro) => {
        console.error("Erro ao ler anúncios:", erro);
        elementos.carregando.classList.add("oculto");
        mostrarErro(
          "Não foi possível carregar os profissionais agora. Verifique a conexão e as regras do Firestore (firestore.rules) e recarregue a página."
        );
      }
    );
  } catch (erro) {
    console.error("Erro ao iniciar o Firebase:", erro);
    elementos.carregando.classList.add("oculto");
    mostrarErro(
      "Não foi possível conectar ao banco de dados. Confira os dados em assets/js/firebase-config.js e a sua conexão com a internet."
    );
  }
}

iniciar();
