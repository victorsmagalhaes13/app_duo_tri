/* Miolim — configuração da nuvem (Firebase). Passo a passo em firebase/README.md.
   Deixe firebase.apiKey/projectId vazios para o modo só-local (sem login, visitas nem painel na nuvem).
   A apiKey do Firebase é pública por natureza: quem protege os dados são as regras (firebase/firestore.rules). */
window.DUOTRI_CONFIG = {
  contas: true,           // false = desliga login, sincronização e ranking; todos jogam como convidado
  firebase: {
    apiKey: 'AIzaSyCcZjFQoRDERMHBJxm3KkrwMjcjlRD-D6o',
    authDomain: 'appduotri.firebaseapp.com',
    projectId: 'appduotri',
    appId: '1:70225353193:web:e229045a4f2ad35c785378',
  },
  /* Miolim City (/miolim-city): servidores que ajudam os navegadores a se conectarem direto (WebRTC). Só o STUN não atravessa
     algumas redes (empresas, parte das operadoras); para isso acrescente um TURN: { urls: 'turn:…', username: '…', credential: '…' }. */
  cidade: { ice: [{ urls: 'stun:stun.l.google.com:19302' }] },
  /* Anúncios (Google AdSense; shared/anuncios.js). Ligar/desligar e a frequência ficam no /painel_admin.
     adsense: ID do editor (ca-pub-...); vazio = nunca mostra anúncio.
     banner: ID do bloco de anúncio "display" criado no AdSense, usado nas faixas do dashboard.
     teste: true = anúncios de teste do Google (sem contar impressões); em localhost já é sempre teste.
     Lembre de pôr o mesmo pub-... no public/ads.txt. Dentro do app nativo (Capacitor) não aparece: lá é AdMob. */
  anuncios: {
    adsense: 'ca-pub-8099133137390581',
    banner: '5599508002',
    teste: false,
    exigirSemBloqueador: true, // trava o site com bloqueador de anúncios ligado (shared/acesso.js); false = desliga
  },
};
