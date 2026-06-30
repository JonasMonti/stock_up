// Estende o app.json para permitir injetar o URL da API no momento do build
// (ex.: o endereço público do Tailscale Funnel), via variável STOCKUP_API_URL.
// O ecrã de login continua a permitir alterar o servidor em tempo de execução;
// este valor é apenas o predefinido com que a app instalada arranca.
module.exports = ({ config }) => ({
  ...config,
  extra: {
    ...config.extra,
    apiUrl: process.env.STOCKUP_API_URL || config.extra?.apiUrl || 'http://localhost:4000',
  },
});
