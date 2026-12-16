// Inicialização do Firebase do projeto rj-terapia (configuração
// em firebase-config.js). O SDK é carregado dinamicamente do CDN
// oficial (gstatic); se a configuração for removida/placeholder,
// as páginas abrem normalmente e mostram o aviso em português.
// O módulo de Storage é carregado, mas o upload fica desligado
// por flag em site-config.js até o Storage ser ativado (Blaze).

import { FIREBASE_CONFIG } from "./firebase-config.js";

const VERSAO_SDK = "10.14.1";
const BASE_SDK = `https://www.gstatic.com/firebasejs/${VERSAO_SDK}`;

function ehPlaceholder(valor) {
  if (!valor || typeof valor !== "string") return true;
  return /COLE_AQUI|SEU_|seu-projeto|placeholder|xxxx/i.test(valor);
}

export function firebaseConfigurado() {
  return (
    !ehPlaceholder(FIREBASE_CONFIG.apiKey) &&
    !ehPlaceholder(FIREBASE_CONFIG.authDomain) &&
    !ehPlaceholder(FIREBASE_CONFIG.projectId) &&
    !ehPlaceholder(FIREBASE_CONFIG.appId)
  );
}

let promessaServicos = null;

/**
 * Carrega o SDK e devolve { app, auth, db, storage, modulos }.
 * Só deve ser chamado quando firebaseConfigurado() for true.
 */
export function obterFirebase() {
  if (!promessaServicos) {
    promessaServicos = (async () => {
      const [appMod, authMod, firestoreMod, storageMod] = await Promise.all([
        import(`${BASE_SDK}/firebase-app.js`),
        import(`${BASE_SDK}/firebase-auth.js`),
        import(`${BASE_SDK}/firebase-firestore.js`),
        import(`${BASE_SDK}/firebase-storage.js`),
      ]);

      const app = appMod.initializeApp(FIREBASE_CONFIG);
      return {
        app,
        auth: authMod.getAuth(app),
        db: firestoreMod.getFirestore(app),
        storage: storageMod.getStorage(app),
        authMod,
        firestoreMod,
        storageMod,
      };
    })();
  }
  return promessaServicos;
}
