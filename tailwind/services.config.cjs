// Páginas internas: usan los colores y el menú de assets/css/portada.css
module.exports = {
  content: [
    './diseno-web-santo-domingo/index.html',
    './posicionamiento-google-maps/index.html',
    './automatizacion-whatsapp-ia/index.html',
    './crm-a-medida/index.html',
    './casos-de-exito/**/*.html',
    './paginas-web-*/index.html',
    './privacidad/index.html',
    './terminos/index.html'
  ],
  theme: {
    extend: {
      colors: {
        noche: '#0b1322', noche2: '#131e33', linea: '#2b3a57', niebla: '#eef2f8', raya: '#cfd8e6',
        tinta: '#0f1a2e', tinta2: '#43506a', claro: '#d3dbea', naranja: '#f08a2c', naranja2: '#ffa04a', cobre: '#a64b00'
      },
      fontFamily: { sans: ['Plus Jakarta Sans', 'system-ui', 'sans-serif'] }
    }
  }
};
