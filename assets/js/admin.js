// Área administrativa do RJ Terapia: login com Google + cadastro
// de anúncios/perfis de profissionais (coleção "anuncios").
// A segurança de verdade fica nas regras do Firestore/Storage;
// a allowlist aqui serve para mostrar a tela certa para cada usuário.

import {
  SITE_CONFIG,
  emailEhAdministrador,
} from "./site-config.js";
import { firebaseConfigurado, obterFirebase } from "./firebase-app.js";
import { PRODUTOS_INICIAIS } from "./produtos-iniciais.js";
import { GRUPOS_OPCOES } from "./opcoes.js";
import {
  analisarPreco,
  analisarWhatsApp,
  formatarWhatsApp,
  aplicarNomeDoSite,
  compararOrdemPadrao,
  escaparHtml,
  formatarPreco,
  normalizarTexto,
  precoParaCampo,
  urlImagemSegura,
  urlSegura,
} from "./utils.js";

aplicarNomeDoSite(SITE_CONFIG);

// Caixas de seleção dos grupos de opções (tipos de massagem, pagamento…)
const gruposOpcoesEl = document.querySelector("#grupos-opcoes");
if (gruposOpcoesEl) {
  gruposOpcoesEl.innerHTML = GRUPOS_OPCOES.map((grupo) => `
    <fieldset class="grupo-opcoes"><legend>${escaparHtml(grupo.titulo)}</legend>
      <div class="opcoes-lista">${grupo.opcoes.map((opcao) => `
        <label class="opcao-chip"><input type="checkbox" value="${escaparHtml(opcao)}"> ${escaparHtml(opcao)}</label>`).join("")}
      </div></fieldset>`).join("");
}
function opcoesMarcadas() {
  return [...document.querySelectorAll("#grupos-opcoes input:checked")].map((i) => i.value);
}
function marcarOpcoes(lista) {
  const marcadas = new Set(Array.isArray(lista) ? lista : []);
  document.querySelectorAll("#grupos-opcoes input").forEach((i) => { i.checked = marcadas.has(i.value); });
}

const $ = (seletor) => document.querySelector(seletor);

const elementos = {
  avisoConfiguracao: $("#aviso-configuracao"),
  mensagem: $("#mensagem"),
  telaLogin: $("#tela-login"),
  telaNegado: $("#tela-negado"),
  telaAdmin: $("#tela-admin"),
  textoNegado: $("#texto-negado"),
  botaoEntrar: $("#botao-entrar-google"),
  botaoSairTopo: $("#botao-sair-topo"),
  botaoSairNegado: $("#botao-sair-negado"),
  usuarioLogado: $("#usuario-logado"),
  loginAjuda: $("#login-ajuda"),
  statTotal: $("#stat-total"),
  statPublicados: $("#stat-publicados"),
  statRascunhos: $("#stat-rascunhos"),
  statVerificados: $("#stat-verificados"),
  tituloFormulario: $("#titulo-formulario"),
  formulario: $("#formulario-anuncio"),
  botaoSalvar: $("#botao-salvar"),
  botaoCancelarEdicao: $("#botao-cancelar-edicao"),
  listaServicos: $("#lista-servicos"),
  previaImagem: $("#previa-imagem"),
  avisoUploadStorage: $("#aviso-upload-storage"),
  botaoRemoverImagem: $("#botao-remover-imagem"),
  botaoImportar: $("#botao-importar-iniciais"),
  busca: $("#busca-admin"),
  filtro: $("#filtro-admin"),
  contagem: $("#contagem-admin"),
  lista: $("#lista-admin"),
  vazio: $("#estado-vazio-admin"),
  semResultado: $("#estado-sem-resultado-admin"),
  modalExcluir: $("#modal-excluir"),
  textoExcluir: $("#texto-excluir"),
  confirmarExcluir: $("#botao-confirmar-excluir"),
  cancelarExcluir: $("#botao-cancelar-excluir"),
  campos: {
    nome: $("#campo-nome"),
    servico: $("#campo-servico"),
    descricaoCurta: $("#campo-descricao-curta"),
    descricaoCompleta: $("#campo-descricao-completa"),
    preco: $("#campo-preco"),
    horario: $("#campo-horario"),
    duracao: $("#campo-duracao"),
    imagemArquivo: $("#campo-imagem-arquivo"),
    imagemUrl: $("#campo-imagem-url"),
    whatsapp: $("#campo-whatsapp"),
    tags: $("#campo-tags"),
    idade: $("#campo-idade"),
    bairro: $("#campo-bairro"),
    cidade: $("#campo-cidade"),
    ordem: $("#campo-ordem"),
    publicado: $("#campo-publicado"),
    destaque: $("#campo-destaque"),
    verificado: $("#campo-verificado"),
  },
};

// Upload por arquivo depende do Firebase Storage, ainda não
// ativado no projeto (exige plano Blaze). A flag fica em
// site-config.js; com false, o campo de arquivo é desativado
// e o cadastro usa URL da foto ou a ilustração local.
const UPLOAD_STORAGE_ATIVO = SITE_CONFIG.uploadStorageAtivo === true;

const TAMANHO_MAX_IMAGEM = 5 * 1024 * 1024; // 5 MB (igual ao storage.rules)
const TIPOS_IMAGEM = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];

let servicos = null; // { auth, db, storage, authMod, firestoreMod, storageMod }
let anuncios = [];
let anuncioEmEdicao = null;
let anuncioParaExcluir = null;
let cancelarAssinatura = null;
let urlPreviaLocal = null;
let removerImagemAtual = false;
let temporizadorMensagem = null;

function mostrarMensagem(texto, tipo = "sucesso") {
  elementos.mensagem.textContent = texto;
  elementos.mensagem.className = "aviso";
  if (tipo === "erro") elementos.mensagem.classList.add("aviso-erro");
  if (tipo === "sucesso") elementos.mensagem.classList.add("aviso-sucesso");
  elementos.mensagem.classList.remove("oculto");
  clearTimeout(temporizadorMensagem);
  if (tipo === "sucesso") {
    temporizadorMensagem = setTimeout(() => elementos.mensagem.classList.add("oculto"), 6000);
  }
  elementos.mensagem.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function mostrarTela(nome) {
  elementos.telaLogin.classList.toggle("oculto", nome !== "login");
  elementos.telaNegado.classList.toggle("oculto", nome !== "negado");
  elementos.telaAdmin.classList.toggle("oculto", nome !== "admin");
}

/* ---------------- Lista de anúncios ---------------- */

function etiquetasHtml(anuncio) {
  const etiquetas = [
    anuncio.publicado
      ? '<span class="etiqueta etiqueta-publicado">Publicado</span>'
      : '<span class="etiqueta etiqueta-rascunho">Rascunho</span>',
  ];
  if (anuncio.destaque) etiquetas.push('<span class="etiqueta etiqueta-destaque">★ Destaque</span>');
  if (anuncio.verificado) etiquetas.push('<span class="etiqueta etiqueta-verificado">✓ Verificado</span>');
  return etiquetas.join("");
}

function itemHtml(anuncio) {
  const imagem = urlImagemSegura(anuncio.imagemUrl);
  const miniatura = imagem
    ? `<img class="miniatura" src="${escaparHtml(imagem)}" alt="Foto de ${escaparHtml(anuncio.nome)}" loading="lazy">`
    : '<div class="miniatura-vazia" aria-hidden="true">📦</div>';

  const preco =
    anuncio.preco === null || anuncio.preco === undefined
      ? "Preço sob consulta"
      : `a partir de ${formatarPreco(anuncio.preco)}`;
  const local = [anuncio.bairro, anuncio.cidade].filter(Boolean).join(" · ");
  const whatsapp = anuncio.whatsapp ? ` · 💬 ${formatarWhatsApp(anuncio.whatsapp)}` : "";

  return `
    <article class="item-admin" data-anuncio-id="${escaparHtml(anuncio.id)}">
      ${miniatura}
      <div>
        <h3>${escaparHtml(anuncio.nome)}</h3>
        <p class="meta">${escaparHtml(anuncio.servico || "Terapia")} · 📍 ${escaparHtml(local)}<br><strong>${escaparHtml(preco)}</strong>${escaparHtml(whatsapp)}</p>
        <div class="etiquetas">${etiquetasHtml(anuncio)}</div>
        <div class="acoes-item">
          <button type="button" class="botao botao-secundario botao-pequeno" data-acao="editar">✏️ Editar</button>
          <button type="button" class="botao botao-secundario botao-pequeno" data-acao="publicar">
            ${anuncio.publicado ? "🙈 Ocultar" : "👁️ Publicar"}
          </button>
          <button type="button" class="botao botao-secundario botao-pequeno" data-acao="destaque">
            ${anuncio.destaque ? "☆ Tirar destaque" : "★ Destacar"}
          </button>
          <button type="button" class="botao botao-secundario botao-pequeno" data-acao="verificado">
            ${anuncio.verificado ? "✕ Tirar verificado" : "✓ Marcar verificado"}
          </button>
          <button type="button" class="botao botao-perigo botao-pequeno" data-acao="excluir">🗑️ Excluir</button>
        </div>
      </div>
    </article>`;
}

function anunciosFiltrados() {
  const termo = normalizarTexto(elementos.busca.value);
  const filtro = elementos.filtro.value;

  return anuncios
    .filter((anuncio) => {
      if (filtro === "publicados" && !anuncio.publicado) return false;
      if (filtro === "rascunhos" && anuncio.publicado) return false;
      if (filtro === "destaques" && !anuncio.destaque) return false;
      if (filtro === "verificados" && !anuncio.verificado) return false;
      if (!termo) return true;
      return normalizarTexto(
        `${anuncio.nome} ${anuncio.servico} ${anuncio.bairro} ${anuncio.cidade} ${anuncio.descricaoCurta} ${anuncio.descricaoCompleta} ${(anuncio.tags || []).join(" ")}`
      ).includes(termo);
    })
    .sort(compararOrdemPadrao);
}

function renderizarLista() {
  elementos.statTotal.textContent = anuncios.length;
  elementos.statPublicados.textContent = anuncios.filter((p) => p.publicado).length;
  elementos.statRascunhos.textContent = anuncios.filter((p) => !p.publicado).length;
  elementos.statVerificados.textContent = anuncios.filter((p) => p.verificado).length;

  const servicosPadrao = [
    "Massagem Relaxante",
    "Drenagem Linfática",
    "Massagem Terapêutica",
  ];
  const servicos = [
    ...new Set([
      ...servicosPadrao,
      ...anuncios.flatMap((p) =>
        String(p.servico || "").split(",").map((c) => c.trim()).filter(Boolean)
      ),
    ]),
  ].sort((a, b) => a.localeCompare(b, "pt-BR"));
  elementos.listaServicos.innerHTML = servicos
    .map((c) => `<option value="${escaparHtml(c)}"></option>`)
    .join("");

  const lista = anunciosFiltrados();
  elementos.lista.innerHTML = lista.map(itemHtml).join("");
  elementos.vazio.classList.toggle("oculto", anuncios.length !== 0);
  elementos.semResultado.classList.toggle("oculto", !(anuncios.length > 0 && lista.length === 0));
  elementos.contagem.textContent =
    anuncios.length === 0
      ? ""
      : `Mostrando ${lista.length} de ${anuncios.length} anúncio(s).`;
}

/* ---------------- Formulário ---------------- */

function definirErro(campo, idErro, mensagem) {
  const elementoErro = document.querySelector(idErro);
  if (mensagem) {
    elementoErro.textContent = mensagem;
    elementoErro.classList.remove("oculto");
    campo.setAttribute("aria-invalid", "true");
  } else {
    elementoErro.textContent = "";
    elementoErro.classList.add("oculto");
    campo.removeAttribute("aria-invalid");
  }
  return !mensagem;
}

function atualizarPrevia(origem, valor) {
  if (urlPreviaLocal) {
    URL.revokeObjectURL(urlPreviaLocal);
    urlPreviaLocal = null;
  }
  if (origem === "arquivo" && valor) {
    urlPreviaLocal = URL.createObjectURL(valor);
    elementos.previaImagem.innerHTML = `<img src="${urlPreviaLocal}" alt="Pré-visualização da foto escolhida">`;
  } else if (origem === "url" && urlImagemSegura(valor)) {
    elementos.previaImagem.innerHTML = `<img src="${escaparHtml(urlImagemSegura(valor))}" alt="Pré-visualização da imagem do endereço informado">`;
  } else {
    elementos.previaImagem.innerHTML = "<span>Nenhuma imagem selecionada</span>";
  }
  const temImagem = origem !== "nenhuma" && Boolean(valor);
  elementos.botaoRemoverImagem.classList.toggle("oculto", !temImagem);
}

function limparFormulario() {
  anuncioEmEdicao = null;
  removerImagemAtual = false;
  elementos.formulario.reset();
  marcarOpcoes([]);
  elementos.campos.publicado.checked = true;
  elementos.tituloFormulario.textContent = "Novo anúncio";
  elementos.botaoSalvar.textContent = "Cadastrar anúncio";
  elementos.botaoCancelarEdicao.classList.add("oculto");
  atualizarPrevia("nenhuma", null);
  for (const [campo, idErro] of [
    [elementos.campos.nome, "#erro-nome"],
    [elementos.campos.servico, "#erro-servico"],
    [elementos.campos.cidade, "#erro-cidade"],
    [elementos.campos.descricaoCurta, "#erro-descricao-curta"],
    [elementos.campos.preco, "#erro-preco"],
    [elementos.campos.whatsapp, "#erro-whatsapp"],
    [elementos.campos.tags, "#erro-tags"],
    [elementos.campos.imagemArquivo, "#erro-imagem"],
    [elementos.campos.imagemUrl, "#erro-imagem-url"],
    [elementos.campos.ordem, "#erro-ordem"],
  ]) {
    definirErro(campo, idErro, null);
  }
}

function preencherFormulario(anuncio) {
  anuncioEmEdicao = anuncio;
  removerImagemAtual = false;
  elementos.campos.nome.value = anuncio.nome || "";
  elementos.campos.servico.value = anuncio.servico || "";
  elementos.campos.bairro.value = anuncio.bairro || "";
  elementos.campos.cidade.value = anuncio.cidade || "";
  elementos.campos.descricaoCurta.value = anuncio.descricaoCurta || "";
  elementos.campos.descricaoCompleta.value = anuncio.descricaoCompleta || "";
  elementos.campos.preco.value =
    anuncio.preco === null || anuncio.preco === undefined
      ? ""
      : precoParaCampo(anuncio.preco);
  elementos.campos.horario.value = anuncio.horario || "";
  elementos.campos.duracao.value = anuncio.duracao || "";
  elementos.campos.imagemArquivo.value = "";
  // Imagem enviada por upload não vai para o campo de URL;
  // ela é mantida automaticamente se nenhum arquivo novo for escolhido.
  elementos.campos.imagemUrl.value = anuncio.imagemPath ? "" : anuncio.imagemUrl || "";
  elementos.campos.whatsapp.value = anuncio.whatsapp || "";
  elementos.campos.tags.value = Array.isArray(anuncio.tags) ? anuncio.tags.join(", ") : "";
  elementos.campos.idade.value = anuncio.idade ?? "";
  marcarOpcoes(anuncio.opcoes);
  elementos.campos.ordem.value =
    anuncio.ordem === null || anuncio.ordem === undefined ? "" : anuncio.ordem;
  elementos.campos.publicado.checked = Boolean(anuncio.publicado);
  elementos.campos.destaque.checked = Boolean(anuncio.destaque);
  elementos.campos.verificado.checked = Boolean(anuncio.verificado);

  atualizarPrevia(anuncio.imagemUrl ? "url" : "nenhuma", anuncio.imagemUrl || null);

  elementos.tituloFormulario.textContent = `Editando: ${anuncio.nome}`;
  elementos.botaoSalvar.textContent = "Salvar alterações";
  elementos.botaoCancelarEdicao.classList.remove("oculto");
  elementos.formulario.scrollIntoView({ behavior: "smooth", block: "start" });
  elementos.campos.nome.focus({ preventScroll: true });
}

function validarFormulario() {
  const c = elementos.campos;
  const resultados = [];

  const nome = c.nome.value.trim();
  resultados.push(
    definirErro(c.nome, "#erro-nome", nome ? null : "Informe o nome do profissional ou anunciante.")
  );

  const servico = c.servico.value.trim();
  resultados.push(
    definirErro(c.servico, "#erro-servico", servico ? null : "Informe o tipo de serviço.")
  );

  const bairro = c.bairro.value.trim();
  const cidade = c.cidade.value.trim();
  resultados.push(
    definirErro(c.cidade, "#erro-cidade", cidade ? null : "Informe a cidade de atendimento.")
  );

  const descricaoCurta = c.descricaoCurta.value.trim();
  resultados.push(
    definirErro(
      c.descricaoCurta,
      "#erro-descricao-curta",
      descricaoCurta ? null : "Informe uma descrição curta para o cartão da vitrine."
    )
  );

  // Preço é opcional: vazio vira "sob consulta" na vitrine.
  const precoTexto = c.preco.value.trim();
  const preco = precoTexto ? analisarPreco(precoTexto) : null;
  resultados.push(
    definirErro(
      c.preco,
      "#erro-preco",
      precoTexto && preco === null
        ? "Preço inválido. Use o formato 120,00 ou deixe vazio."
        : null
    )
  );

  const horario = c.horario.value.trim();
  const duracao = c.duracao.value.trim();

  const whatsappTexto = c.whatsapp.value.trim();
  const whatsappAnalisado = analisarWhatsApp(whatsappTexto);
  resultados.push(
    definirErro(
      c.whatsapp,
      "#erro-whatsapp",
      whatsappAnalisado === null
        ? "WhatsApp inválido. Use um número com DDD, ex.: (21) 99999-8888, ou um link wa.me."
        : null
    )
  );
  const whatsapp = whatsappAnalisado || null;

  const tags = [
    ...new Set(
      c.tags.value
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean)
    ),
  ];
  resultados.push(
    definirErro(
      c.tags,
      "#erro-tags",
      tags.length > 8
        ? "Use no máximo 8 tags."
        : tags.some((tag) => tag.length > 30)
          ? "Cada tag pode ter até 30 caracteres."
          : null
    )
  );

  const arquivo = UPLOAD_STORAGE_ATIVO ? c.imagemArquivo.files?.[0] || null : null;
  resultados.push(
    definirErro(
      c.imagemArquivo,
      "#erro-imagem",
      arquivo && !TIPOS_IMAGEM.includes(arquivo.type)
        ? "Formato não aceito. Envie JPG, PNG, WebP, GIF ou AVIF."
        : arquivo && arquivo.size > TAMANHO_MAX_IMAGEM
          ? "A imagem passa de 5 MB. Escolha uma foto menor."
          : null
    )
  );

  const imagemUrlTexto = c.imagemUrl.value.trim();
  const imagemUrl = imagemUrlTexto ? urlImagemSegura(imagemUrlTexto) : null;
  resultados.push(
    definirErro(
      c.imagemUrl,
      "#erro-imagem-url",
      imagemUrlTexto && !imagemUrl
        ? "Endereço de foto inválido. Use https://, http:// ou um arquivo local assets/…"
        : null
    )
  );

  const ordemTexto = c.ordem.value.trim();
  const ordem = ordemTexto === "" ? null : Number(ordemTexto);
  resultados.push(
    definirErro(
      c.ordem,
      "#erro-ordem",
      ordem !== null && !Number.isInteger(ordem) ? "A ordem precisa ser um número inteiro." : null
    )
  );

  if (resultados.includes(false)) {
    const primeiroInvalido = elementos.formulario.querySelector('[aria-invalid="true"]');
    primeiroInvalido?.focus();
    return null;
  }

  return {
    nome,
    servico,
    bairro,
    cidade,
    descricaoCurta,
    descricaoCompleta: c.descricaoCompleta.value.trim(),
    preco,
    horario,
    duracao,
    whatsapp,
    tags,
    idade: c.idade.value === "" ? null : Number(c.idade.value),
    opcoes: opcoesMarcadas(),
    arquivo,
    imagemUrl,
    ordem,
    publicado: c.publicado.checked,
    destaque: c.destaque.checked,
    verificado: c.verificado.checked,
  };
}

function nomeArquivoSeguro(nomeOriginal) {
  const limpo = normalizarTexto(nomeOriginal)
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return limpo || "foto-anuncio.jpg";
}

async function enviarImagem(arquivo) {
  if (!UPLOAD_STORAGE_ATIVO) {
    throw new Error("Upload de foto por arquivo desativado: Firebase Storage pendente.");
  }
  const { storage, storageMod } = servicos;
  const { ref, uploadBytes, getDownloadURL } = storageMod;
  const caminho = `anuncios/${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${nomeArquivoSeguro(arquivo.name)}`;
  const referencia = ref(storage, caminho);
  await uploadBytes(referencia, arquivo, { contentType: arquivo.type });
  const url = await getDownloadURL(referencia);
  return { url, caminho };
}

async function apagarImagemStorage(caminho) {
  // Sem Storage ativo, não tenta apagar: editar/excluir anúncio
  // com imagemPath antigo nunca trava por causa da foto.
  if (!caminho || !UPLOAD_STORAGE_ATIVO) return;
  try {
    const { ref, deleteObject } = servicos.storageMod;
    await deleteObject(ref(servicos.storage, caminho));
  } catch (erro) {
    // Se a foto antiga não apagar, o anúncio continua correto;
    // só sobra um arquivo no Storage. Não bloqueia o usuário.
    console.warn("Não foi possível apagar a imagem antiga:", erro);
  }
}

async function salvarAnuncio(evento) {
  evento.preventDefault();
  const dados = validarFormulario();
  if (!dados) {
    mostrarMensagem("Confira os campos marcados em vermelho e tente de novo.", "erro");
    return;
  }

  const { db, firestoreMod } = servicos;
  const { collection, doc, addDoc, updateDoc, serverTimestamp } = firestoreMod;
  const editando = anuncioEmEdicao;
  const caminhoImagemAntiga = editando?.imagemPath || null;

  elementos.botaoSalvar.disabled = true;
  elementos.botaoSalvar.textContent = "Salvando…";

  let imagemEnviada = null;
  try {
    let imagemUrl = null;
    let imagemPath = null;

    if (dados.arquivo) {
      imagemEnviada = await enviarImagem(dados.arquivo);
      imagemUrl = imagemEnviada.url;
      imagemPath = imagemEnviada.caminho;
    } else if (removerImagemAtual) {
      imagemUrl = null;
      imagemPath = null;
    } else if (dados.imagemUrl) {
      imagemUrl = dados.imagemUrl;
      imagemPath = null;
    } else if (editando?.imagemPath) {
      // Mantém a foto enviada anteriormente.
      imagemUrl = editando.imagemUrl || null;
      imagemPath = editando.imagemPath;
    }

    const documento = {
      nome: dados.nome,
      servico: dados.servico,
      bairro: dados.bairro,
      cidade: dados.cidade,
      descricaoCurta: dados.descricaoCurta,
      descricaoCompleta: dados.descricaoCompleta,
      preco: dados.preco,
      horario: dados.horario,
      duracao: dados.duracao,
      whatsapp: dados.whatsapp,
      tags: dados.tags,
      idade: dados.idade,
      opcoes: dados.opcoes,
      imagemUrl,
      imagemPath,
      ordem: dados.ordem,
      destaque: dados.destaque,
      verificado: dados.verificado,
      publicado: dados.publicado,
      atualizadoEm: serverTimestamp(),
    };

    if (editando) {
      await updateDoc(doc(db, "anuncios", editando.id), documento);
    } else {
      await addDoc(collection(db, "anuncios"), {
        ...documento,
        criadoEm: serverTimestamp(),
      });
    }

    // Só apaga a foto antiga depois que o anúncio foi salvo.
    if (caminhoImagemAntiga && caminhoImagemAntiga !== imagemPath) {
      await apagarImagemStorage(caminhoImagemAntiga);
    }

    mostrarMensagem(
      editando
        ? `Anúncio “${dados.nome}” atualizado com sucesso.`
        : `Anúncio “${dados.nome}” cadastrado com sucesso${dados.publicado ? " e já está na vitrine" : " como rascunho"}.`
    );
    limparFormulario();
  } catch (erro) {
    console.error("Erro ao salvar anúncio:", erro);
    if (imagemEnviada) await apagarImagemStorage(imagemEnviada.caminho);
    mostrarMensagem(
      erro?.code === "permission-denied"
        ? "Sem permissão para salvar. Confira se o seu e-mail está em firestore.rules e se as regras foram publicadas."
        : "Não foi possível salvar o anúncio. Verifique a conexão e tente novamente.",
      "erro"
    );
  } finally {
    elementos.botaoSalvar.disabled = false;
    elementos.botaoSalvar.textContent = anuncioEmEdicao
      ? "Salvar alterações"
      : "Cadastrar anúncio";
  }
}

/* ---------------- Ações da lista ---------------- */

async function alternarCampo(anuncio, campo, rotulo) {
  const { db, firestoreMod } = servicos;
  const { doc, updateDoc, serverTimestamp } = firestoreMod;
  try {
    await updateDoc(doc(db, "anuncios", anuncio.id), {
      [campo]: !anuncio[campo],
      atualizadoEm: serverTimestamp(),
    });
    mostrarMensagem(`“${anuncio.nome}”: ${rotulo} atualizado.`);
  } catch (erro) {
    console.error("Erro ao atualizar anúncio:", erro);
    mostrarMensagem("Não foi possível atualizar o anúncio. Tente novamente.", "erro");
  }
}

elementos.lista.addEventListener("click", (evento) => {
  const botao = evento.target.closest("[data-acao]");
  if (!botao) return;
  const id = evento.target.closest("[data-anuncio-id]")?.dataset.anuncioId;
  const anuncio = anuncios.find((p) => p.id === id);
  if (!anuncio) return;

  switch (botao.dataset.acao) {
    case "editar":
      preencherFormulario(anuncio);
      break;
    case "publicar":
      alternarCampo(anuncio, "publicado", anuncio.publicado ? "oculto da vitrine" : "publicado na vitrine");
      break;
    case "destaque":
      alternarCampo(anuncio, "destaque", anuncio.destaque ? "destaque removido" : "destaque ativado");
      break;
    case "verificado":
      alternarCampo(anuncio, "verificado", anuncio.verificado ? "selo de verificado removido" : "marcado como verificado");
      break;
    case "excluir":
      anuncioParaExcluir = anuncio;
      elementos.textoExcluir.textContent =
        `Você está prestes a excluir o anúncio “${anuncio.nome}” para sempre. ` +
        "Ele sai da vitrine e do cadastro. Essa ação não tem volta.";
      if (typeof elementos.modalExcluir.showModal === "function") {
        elementos.modalExcluir.showModal();
      } else {
        elementos.modalExcluir.setAttribute("open", "");
      }
      break;
  }
});

elementos.cancelarExcluir.addEventListener("click", () => {
  anuncioParaExcluir = null;
  elementos.modalExcluir.close();
});

elementos.confirmarExcluir.addEventListener("click", async () => {
  if (!anuncioParaExcluir) return;
  const anuncio = anuncioParaExcluir;
  const { db, firestoreMod } = servicos;
  const { doc, deleteDoc } = firestoreMod;

  elementos.confirmarExcluir.disabled = true;
  elementos.confirmarExcluir.textContent = "Excluindo…";
  try {
    await deleteDoc(doc(db, "anuncios", anuncio.id));
    await apagarImagemStorage(anuncio.imagemPath);
    if (anuncioEmEdicao?.id === anuncio.id) limparFormulario();
    mostrarMensagem(`Anúncio “${anuncio.nome}” excluído.`);
    elementos.modalExcluir.close();
    anuncioParaExcluir = null;
  } catch (erro) {
    console.error("Erro ao excluir anúncio:", erro);
    mostrarMensagem("Não foi possível excluir o anúncio. Tente novamente.", "erro");
  } finally {
    elementos.confirmarExcluir.disabled = false;
    elementos.confirmarExcluir.textContent = "Sim, excluir";
  }
});

/* ---------------- Eventos do formulário ---------------- */

elementos.formulario.addEventListener("submit", salvarAnuncio);
elementos.botaoCancelarEdicao.addEventListener("click", limparFormulario);
elementos.busca.addEventListener("input", renderizarLista);
elementos.filtro.addEventListener("change", renderizarLista);

elementos.campos.imagemArquivo.addEventListener("change", () => {
  const arquivo = elementos.campos.imagemArquivo.files?.[0];
  removerImagemAtual = false;
  if (arquivo) {
    atualizarPrevia("arquivo", arquivo);
  } else if (elementos.campos.imagemUrl.value.trim()) {
    atualizarPrevia("url", elementos.campos.imagemUrl.value.trim());
  } else if (anuncioEmEdicao?.imagemUrl) {
    atualizarPrevia("url", anuncioEmEdicao.imagemUrl);
  } else {
    atualizarPrevia("nenhuma", null);
  }
});

elementos.campos.imagemUrl.addEventListener("input", () => {
  if (elementos.campos.imagemArquivo.files?.[0]) return;
  removerImagemAtual = false;
  const valor = elementos.campos.imagemUrl.value.trim();
  atualizarPrevia(valor ? "url" : "nenhuma", valor || null);
});

elementos.botaoRemoverImagem.addEventListener("click", () => {
  removerImagemAtual = true;
  elementos.campos.imagemArquivo.value = "";
  elementos.campos.imagemUrl.value = "";
  atualizarPrevia("nenhuma", null);
});

/* ---------------- Importação dos produtos iniciais ---------------- */

async function importarProdutosIniciais() {
  const { db, firestoreMod } = servicos;
  const { doc, setDoc, serverTimestamp } = firestoreMod;

  const existentes = new Set(anuncios.map((anuncio) => anuncio.id));
  const faltantes = PRODUTOS_INICIAIS.filter((item) => !existentes.has(item.id));

  if (faltantes.length === 0) {
    mostrarMensagem(
      "Os 10 produtos iniciais já estão cadastrados. Nada foi duplicado nem sobrescrito."
    );
    return;
  }

  elementos.botaoImportar.disabled = true;
  const textoOriginal = elementos.botaoImportar.textContent;
  elementos.botaoImportar.textContent = "Importando…";
  try {
    for (const item of faltantes) {
      const { id, ...dados } = item;
      // ID estável (slug): importar de novo nunca duplica.
      await setDoc(doc(db, "anuncios", id), {
        ...dados,
        criadoEm: serverTimestamp(),
        atualizadoEm: serverTimestamp(),
      });
    }
    const pulados = PRODUTOS_INICIAIS.length - faltantes.length;
    mostrarMensagem(
      `${faltantes.length} produto(s) inicial(is) importado(s) e já publicado(s) na vitrine` +
        (pulados ? `; ${pulados} já existia(m) e foi/foram mantido(s) como estavam.` : ".") +
        " Agora é só editar preço, WhatsApp, foto e textos de cada um."
    );
  } catch (erro) {
    console.error("Erro ao importar produtos iniciais:", erro);
    mostrarMensagem(
      erro?.code === "permission-denied"
        ? "Sem permissão para importar. Confira o e-mail em firestore.rules e publique as regras no Firebase."
        : "Não foi possível importar agora. Verifique a conexão e tente novamente — os itens já importados não serão duplicados.",
      "erro"
    );
  } finally {
    elementos.botaoImportar.disabled = false;
    elementos.botaoImportar.textContent = textoOriginal;
  }
}

elementos.botaoImportar.addEventListener("click", importarProdutosIniciais);

/* ---------------- Autenticação ---------------- */

function assinarAnuncios() {
  const { db, firestoreMod } = servicos;
  const { collection, onSnapshot } = firestoreMod;
  cancelarAssinatura?.();
  cancelarAssinatura = onSnapshot(
    collection(db, "anuncios"),
    (snapshot) => {
      anuncios = snapshot.docs.map((documento) => ({ id: documento.id, ...documento.data() }));
      renderizarLista();
    },
    (erro) => {
      console.error("Erro ao ler anúncios no admin:", erro);
      mostrarMensagem(
        erro?.code === "permission-denied"
          ? "Sem permissão para ler os anúncios. Confira o seu e-mail em firestore.rules e publique as regras no Firebase."
          : "Não foi possível carregar os anúncios. Verifique a conexão e recarregue a página.",
        "erro"
      );
    }
  );
}

async function entrarComGoogle() {
  elementos.botaoEntrar.disabled = true;
  try {
    const { auth, authMod } = servicos;
    const provedor = new authMod.GoogleAuthProvider();
    provedor.setCustomParameters({ prompt: "select_account" });
    await authMod.signInWithPopup(auth, provedor);
  } catch (erro) {
    console.error("Erro no login:", erro);
    const mensagens = {
      "auth/popup-closed-by-user": "A janela de login foi fechada antes de concluir. Tente novamente.",
      "auth/popup-blocked": "O navegador bloqueou a janela de login. Permita pop-ups para este site e tente de novo.",
      "auth/unauthorized-domain":
        "Este domínio não está autorizado no Firebase. Adicione o domínio em Authentication → Settings → Authorized domains (veja o README.md).",
      "auth/operation-not-allowed":
        "O login com Google ainda não foi ativado no Firebase. Ative em Authentication → Sign-in method → Google (veja o README.md).",
    };
    mostrarMensagem(
      mensagens[erro?.code] || "Não foi possível entrar agora. Verifique a conexão e tente novamente.",
      "erro"
    );
  } finally {
    elementos.botaoEntrar.disabled = false;
  }
}

async function sair() {
  try {
    await servicos.authMod.signOut(servicos.auth);
  } catch (erro) {
    console.error("Erro ao sair:", erro);
  }
}

elementos.botaoEntrar.addEventListener("click", entrarComGoogle);
elementos.botaoSairTopo.addEventListener("click", sair);
elementos.botaoSairNegado.addEventListener("click", sair);

function aplicarEstadoUpload() {
  elementos.campos.imagemArquivo.disabled = !UPLOAD_STORAGE_ATIVO;
  if (UPLOAD_STORAGE_ATIVO && elementos.avisoUploadStorage) {
    elementos.avisoUploadStorage.textContent =
      "JPG, PNG, WebP, GIF ou AVIF, até 5 MB. A foto é guardada no Firebase Storage.";
  }
}

async function iniciar() {
  aplicarEstadoUpload();
  if (!firebaseConfigurado()) {
    elementos.avisoConfiguracao.classList.remove("oculto");
    mostrarTela("login");
    elementos.botaoEntrar.disabled = true;
    elementos.loginAjuda.textContent =
      "O botão de login fica desativado até o Firebase ser configurado (veja o README.md).";
    return;
  }

  try {
    servicos = await obterFirebase();
  } catch (erro) {
    console.error("Erro ao carregar o Firebase:", erro);
    mostrarTela("login");
    elementos.botaoEntrar.disabled = true;
    mostrarMensagem(
      "Não foi possível carregar o Firebase. Confira assets/js/firebase-config.js e a conexão com a internet.",
      "erro"
    );
    return;
  }

  servicos.authMod.onAuthStateChanged(servicos.auth, (usuario) => {
    if (!usuario) {
      cancelarAssinatura?.();
      cancelarAssinatura = null;
      anuncios = [];
      elementos.usuarioLogado.classList.add("oculto");
      elementos.botaoSairTopo.classList.add("oculto");
      mostrarTela("login");
      return;
    }

    elementos.usuarioLogado.textContent = usuario.email || "";
    elementos.usuarioLogado.classList.remove("oculto");
    elementos.botaoSairTopo.classList.remove("oculto");

    if (!usuario.emailVerified) {
      elementos.textoNegado.textContent =
        `A conta ${usuario.email} ainda não tem o e-mail verificado no Google. ` +
        "Verifique o e-mail da conta e entre novamente.";
      mostrarTela("negado");
      return;
    }

    if (!emailEhAdministrador(usuario.email)) {
      elementos.textoNegado.textContent =
        `A conta ${usuario.email} não está na lista de administradores do catálogo. ` +
        "Saia e entre com a conta administradora (rjterapia@gmail.com).";
      mostrarTela("negado");
      return;
    }

    mostrarTela("admin");
    limparFormulario();
    assinarAnuncios();
  });
}

iniciar();
