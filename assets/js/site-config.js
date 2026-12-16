// ============================================================
// CONFIGURAÇÃO DO SITE — RJ Terapia
// Nome, slogan, texto do botão e e-mails administradores
// ficam centralizados aqui para trocar fácil depois.
// ============================================================

export const SITE_CONFIG = {
  nome: "RJ Terapia",
  slogan:
    "Encontre profissionais e serviços de terapia e massagem no Rio de Janeiro, perto de você.",

  // Texto do botão de contato no anúncio/perfil.
  textoBotaoExterno: "Chamar no WhatsApp",

  // E-mails do Google autorizados a administrar os anúncios.
  // Grafia confirmada pelo Thyago: rjterapia@gmail.com (com "t").
  // Para trocar no futuro, altere também em firestore.rules e
  // storage.rules (o mesmo e-mail nos três lugares).
  emailsAdministradores: ["rjterapia@gmail.com"],

  // Upload de foto por arquivo (Firebase Storage).
  // Hoje está DESLIGADO: o Storage do projeto rj-terapia ainda
  // não foi ativado porque o console exige o plano Blaze
  // (faturamento), que não foi vinculado. Enquanto estiver
  // false, o admin usa URL da foto ou a ilustração local.
  // Para reativar no futuro: ative o Storage no console,
  // publique storage.rules e troque para true.
  uploadStorageAtivo: false,
};

export function emailEhAdministrador(email) {
  if (!email) return false;
  const normalizado = String(email).trim().toLowerCase();
  return SITE_CONFIG.emailsAdministradores.some(
    (item) => String(item).trim().toLowerCase() === normalizado
  );
}

export function listaAdministradoresEhPlaceholder() {
  return SITE_CONFIG.emailsAdministradores.every((email) =>
    /seu-email|exemplo|placeholder/i.test(String(email))
  );
}
