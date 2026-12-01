/* Duotri — configuração da conta na nuvem (Supabase).
   Deixe vazio para o modo só-local (sem login, tudo salvo no aparelho).
   A "anon key" é pública por natureza: quem protege os dados é o RLS (supabase/migrations). */
window.DUOTRI_CONFIG = {
  supabaseUrl: '',        // ex.: 'https://abcdefgh.supabase.co'
  supabaseAnonKey: '',    // Project Settings → API → anon / publishable key
  anonymous: true,        // cria um convidado anônimo para ranking/sincronização antes do login
};
