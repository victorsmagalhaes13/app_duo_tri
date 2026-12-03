/* Duotri — configuração da conta na nuvem (Supabase).
   Deixe vazio para o modo só-local (sem login, tudo salvo no aparelho).
   A "anon key" é pública por natureza: quem protege os dados é o RLS (supabase/migrations). */
window.DUOTRI_CONFIG = {
  contas: false,          // temporario: desliga login, banco e ranking; todos entram como convidado
  supabaseUrl: 'https://iuuxmkdieukrmvkaijij.supabase.co',
  supabaseAnonKey: 'sb_publishable_wnnY4WunMWTz4Mdf2SMqVA_pinVGy9h',
  anonymous: true,        // cria um convidado anônimo para ranking/sincronização antes do login
};
