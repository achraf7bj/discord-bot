require('dotenv').config();
const { Client, GatewayIntentBits } = require('discord.js');
const cron = require('node-cron');
const axios = require('axios');
const http = require('http');

const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages] });

function obtenerFecha() {
  const dias = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const meses = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const ahora = new Date();
  return `${dias[ahora.getDay()]}, ${ahora.getDate()} de ${meses[ahora.getMonth()]} de ${ahora.getFullYear()}`;
}

async function obtenerDatosSol() {
  try {
    const res = await axios.get('https://api.sunrise-sunset.org/json', {
      params: {
        lat: process.env.LATITUD || 40.4168,
        lng: process.env.LONGITUD || -3.7038,
        formatted: 0,
      },
    });
    const data = res.data.results;
    const amanecer = new Date(data.sunrise).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
    const atardecer = new Date(data.sunset).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
    const duracion = data.day_length;
    const horas = Math.floor(duracion / 3600);
    const minutos = Math.floor((duracion % 3600) / 60);
    return { amanecer, atardecer, duracion: `${horas}h ${minutos}m` };
  } catch {
    return { amanecer: '--:--', atardecer: '--:--', duracion: '--h --m' };
  }
}

async function enviarMensajeDiario() {
  const channel = client.channels.cache.get(process.env.CHANNEL_ID);
  if (!channel) return;

  const fecha = obtenerFecha();
  const sol = await obtenerDatosSol();

  const embed = {
    color: 0xf39c12,
    title: `¡Buenos días! ☀️`,
    description: `@everyone **Es hora de empezar el día con energía!**`,
    fields: [
      { name: '📅 Fecha', value: fecha, inline: true },
      { name: '🌅 Amanecer', value: sol.amanecer, inline: true },
      { name: '🌇 Atardecer', value: sol.atardecer, inline: true },
      { name: '☀️ Horas de sol', value: sol.duracion, inline: true },
    ],
    timestamp: new Date(),
  };

  await channel.send({ content: '@everyone', embeds: [embed] });
}

client.on('error', (err) => {
  console.error('❌ Error en el cliente:', err.message);
});

client.once('ready', () => {
  console.log(`✅ Bot conectado como ${client.user.tag}`);

  const schedule = process.env.CRON_SCHEDULE || '0 9 * * *';
  cron.schedule(schedule, () => {
    enviarMensajeDiario();
  });

  console.log(`⏰ Mensaje diario programado con cron: ${schedule}`);
});

const PORT = process.env.PORT || 3000;
http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('Bot activo');
}).listen(PORT, () => {
  console.log(`Servidor HTTP en puerto ${PORT}`);
});

console.log('🔍 Token presente:', process.env.DISCORD_TOKEN ? 'SÍ' : 'NO');
console.log('🔍 Channel ID:', process.env.CHANNEL_ID || 'NO');

client.login(process.env.DISCORD_TOKEN).catch((err) => {
  console.error('❌ Error al hacer login:', err.message);
});
