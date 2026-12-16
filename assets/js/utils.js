// Funções compartilhadas entre a vitrine e o admin.

export function escaparHtml(valor) {
  return String(valor ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

export function normalizarTexto(valor) {
  return String(valor ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

const formatadorBRL = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export function formatarPreco(valor) {
  const numero = Number(valor);
  if (!Number.isFinite(numero)) return "Preço sob consulta";
  return formatadorBRL.format(numero);
}

/**
 * Converte o texto digitado no campo de preço para número.
 * Aceita "49,90", "49.90", "1.234,56" e "R$ 49,90".
 * Retorna null se não for um preço válido.
 */
export function analisarPreco(texto) {
  if (texto === null || texto === undefined) return null;
  let limpo = String(texto).replace(/[R$\s]/g, "");
  if (!limpo) return null;

  if (limpo.includes(",") && limpo.includes(".")) {
    // Formato brasileiro com milhar: 1.234,56
    limpo = limpo.replaceAll(".", "").replace(",", ".");
  } else if (limpo.includes(",")) {
    limpo = limpo.replace(",", ".");
  }

  if (!/^\d+(\.\d{1,2})?$/.test(limpo)) return null;
  const numero = Number(limpo);
  if (!Number.isFinite(numero) || numero < 0) return null;
  return Math.round(numero * 100) / 100;
}

/** Formata um número para preencher o campo de preço ao editar. */
export function precoParaCampo(valor) {
  const numero = Number(valor);
  if (!Number.isFinite(numero)) return "";
  return numero.toFixed(2).replace(".", ",");
}

/** Imagem: URL http/https ou arquivo local do site (assets/...). */
export function urlImagemSegura(valor) {
  if (!valor) return null;
  const texto = String(valor).trim();
  if (/^assets\/[\w./-]+$/.test(texto) && !texto.includes("..")) return texto;
  return urlSegura(texto);
}

/** Só aceita URLs http/https (evita javascript:, data: etc.). */
export function urlSegura(valor) {
  if (!valor) return null;
  try {
    const url = new URL(String(valor).trim());
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.href;
  } catch {
    return null;
  }
}

/** Timestamp do Firestore (ou Date/number) -> milissegundos. */
export function timestampParaMs(valor) {
  if (!valor) return 0;
  if (typeof valor.toMillis === "function") return valor.toMillis();
  if (valor instanceof Date) return valor.getTime();
  const numero = Number(valor);
  return Number.isFinite(numero) ? numero : 0;
}

/** Ordenação padrão: campo "ordem" primeiro, depois mais recentes. */
export function compararOrdemPadrao(a, b) {
  const ordemA = a.ordem === null || a.ordem === undefined ? Infinity : Number(a.ordem);
  const ordemB = b.ordem === null || b.ordem === undefined ? Infinity : Number(b.ordem);
  if (ordemA !== ordemB) return ordemA - ordemB;
  return timestampParaMs(b.criadoEm) - timestampParaMs(a.criadoEm);
}

/**
 * Valida o WhatsApp de forma tolerante.
 * Aceita número brasileiro com ou sem pontuação/DDI
 * ("(21) 99999-8888", "21999998888", "+55 21 99999-8888")
 * ou link pronto (https://wa.me/5521999998888).
 * Retorna o valor normalizado (só dígitos com DDI, ou a URL)
 * ou null se for inválido. Campo vazio retorna "" (opcional).
 */
export function analisarWhatsApp(texto) {
  const limpo = String(texto ?? "").trim();
  if (!limpo) return "";

  if (/^https?:\/\//i.test(limpo)) {
    const url = urlSegura(limpo);
    if (!url) return null;
    const host = new URL(url).hostname.toLowerCase();
    const hostsWhatsApp = ["wa.me", "api.whatsapp.com", "www.whatsapp.com", "whatsapp.com"];
    return hostsWhatsApp.includes(host) ? url : null;
  }

  let digitos = limpo.replace(/\D/g, "");
  if (digitos.startsWith("0")) digitos = digitos.slice(1);
  // 10 ou 11 dígitos = DDD + número, sem DDI: adiciona o 55.
  if (digitos.length === 10 || digitos.length === 11) digitos = `55${digitos}`;
  // Com DDI: 55 + DDD (2) + número (8 ou 9) = 12 ou 13 dígitos.
  if (!/^55\d{10,11}$/.test(digitos)) return null;
  return digitos;
}

/** Monta o link clicável do WhatsApp a partir do valor guardado. */
export function linkWhatsApp(valor) {
  if (!valor) return null;
  if (/^https?:\/\//i.test(String(valor))) return urlSegura(valor);
  const digitos = String(valor).replace(/\D/g, "");
  return digitos ? `https://wa.me/${digitos}` : null;
}

/** "(21) 99999-8888" para exibição, quando o valor é um número. */
export function formatarWhatsApp(valor) {
  if (!valor || /^https?:\/\//i.test(String(valor))) return "WhatsApp";
  const digitos = String(valor).replace(/\D/g, "").replace(/^55/, "");
  if (digitos.length === 11) {
    return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 7)}-${digitos.slice(7)}`;
  }
  if (digitos.length === 10) {
    return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 6)}-${digitos.slice(6)}`;
  }
  return "WhatsApp";
}

export function aplicarNomeDoSite(config) {
  document.title = document.title
    .replace("Catálogo de Produtos", config.nome)
    .replace("RJ Terapia", config.nome);
  document.querySelectorAll("[data-nome-site]").forEach((elemento) => {
    elemento.textContent = config.nome;
  });
  document.querySelectorAll("[data-slogan-site]").forEach((elemento) => {
    elemento.textContent = config.slogan;
  });
}
