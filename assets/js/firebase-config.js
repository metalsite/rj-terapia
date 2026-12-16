// ============================================================
// CONFIGURAÇÃO DO FIREBASE — projeto RJ Terapia conectado.
// Projeto: rj-terapia (conta rjterapia@gmail.com, plano Spark).
// Authentication (Google) e Firestore já estão ativos; o
// Firebase Storage ainda NÃO foi ativado (exige plano Blaze),
// por isso o upload de foto por arquivo fica desligado em
// site-config.js (uploadStorageAtivo: false).
// A apiKey web identifica o projeto; quem protege os dados
// são as regras do Firestore (firestore.rules).
// ============================================================

export const FIREBASE_CONFIG = {
  apiKey: "AIzaSyD3QsmBYlT5Xjbzy3s3Ilx5gfIus33L-lQ",
  authDomain: "rj-terapia.firebaseapp.com",
  projectId: "rj-terapia",
  storageBucket: "rj-terapia.firebasestorage.app",
  messagingSenderId: "669324458335",
  appId: "1:669324458335:web:ba8c9d21fb4919130fdeea",
};
