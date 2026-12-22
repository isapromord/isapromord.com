// Copia a dist/ solo lo que debe ser público. Una página nueva se agrega a esta lista.
import { cpSync, rmSync } from 'node:fs';

const PUBLIC = [
  'index.html', 'robots.txt', 'sitemap.xml', 'llms.txt', 'llms-full.txt',
  '883bbae592e64215848481a83fe8ca6d.txt', 'google3f4f1a1b04896181.html',
  'assets', 'automatizacion-whatsapp-ia', 'casos-de-exito', 'contrato', 'crm-a-medida',
  'dashboard', 'diseno-web-santo-domingo', 'guia-diseno-web-google-maps-rd',
  'guia-como-salir-en-google-maps', 'guia-negocio-no-aparece-en-google-maps', 'guia-agente-whatsapp-ia', 'guia-como-promocionar-mi-negocio', 'guia-como-vender-por-instagram', 'guia-como-vender-por-internet', 'guias',
  'paginas-web-empresas-de-transporte', 'paginas-web-granjas-y-veterinarias', 'paginas-web-inmobiliarias', 'paginas-web-tiendas-online',
  'posicionamiento-google-maps', 'privacidad', 'propuesta', 'propuestas', 'recibo', 'terminos',
];

rmSync('dist', { recursive: true, force: true });
for (const path of PUBLIC) cpSync(path, `dist/${path}`, { recursive: true });
cpSync('hosting', 'dist', { recursive: true });
