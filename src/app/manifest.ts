import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'M&L Software',
    short_name: 'M&L',
    description:
      'Software house em São Paulo: pagamentos e conciliação, automação de documentos, atendimento no WhatsApp e modernização de sistemas.',
    start_url: '/',
    display: 'browser',
    background_color: '#F4F4F2',
    theme_color: '#0F1513',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
    ]
  };
}
