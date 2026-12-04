const ai = require('./controllers/ai.js');
const domos = require('./controllers/domos.js');

const router = (app) => {
  app.post('/chat', ai.chat);

  app.get('/domos', domos.getDomos);
  app.post('/reset', domos.reset);

  app.get('/', ai.chatPage);
};

module.exports = router;
