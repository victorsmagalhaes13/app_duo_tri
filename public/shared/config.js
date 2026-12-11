/* Duotri — configuração da nuvem (Firebase). Passo a passo em firebase/README.md.
   Deixe firebase.apiKey/projectId vazios para o modo só-local (sem login, visitas nem painel na nuvem).
   A apiKey do Firebase é pública por natureza: quem protege os dados são as regras (firebase/firestore.rules). */
window.DUOTRI_CONFIG = {
  contas: false,          // temporario: desliga login, sincronização e ranking; todos entram como convidado
  firebase: {
    apiKey: 'AIzaSyCcZjFQoRDERMHBJxm3KkrwMjcjlRD-D6o',
    authDomain: 'appduotri.firebaseapp.com',
    projectId: 'appduotri',
    appId: '1:70225353193:web:e229045a4f2ad35c785378',
  },
  anonymous: true,        // cria um convidado anônimo para ranking/sincronização antes do login
};
