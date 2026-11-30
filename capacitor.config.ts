import type { CapacitorConfig } from '@capacitor/cli';

// appId менять ДО первой публикации: потом его изменить нельзя.
const config: CapacitorConfig = {
  appId: 'com.yourstudio.cinnamoncove',
  appName: 'Cinnamon Cove',
  webDir: 'dist',
  backgroundColor: '#fdf3e7',
  ios: { contentInset: 'always' },
  android: { allowMixedContent: false },
};

export default config;
