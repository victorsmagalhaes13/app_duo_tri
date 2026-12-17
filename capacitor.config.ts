import type { CapacitorConfig } from '@capacitor/cli';

// App nativo (Android/iOS) a partir do site estático gerado em out/.
const config: CapacitorConfig = {
  appId: 'app.duotri.jogos',
  appName: 'Miolim',
  webDir: 'out',
  backgroundColor: '#0b0d11',
};

export default config;
