require('dotenv').config({ quiet: true });

if (!process.env.GCCIS_API_KEY) {
  console.log('No GCCIS_API_KEY in .env yet. The page will load, but the AI calls will fail.');
}
const express = require('express');
const expressHandlebars = require('express-handlebars');
const path = require('path');

const router = require('./router.js');

const port = process.env.PORT || process.env.NODE_PORT || 3000;

const app = express();
app.use('/assets', express.static(path.resolve(`${__dirname}/../hosted/`)));
app.use(express.json());
app.engine('handlebars', expressHandlebars.engine({
  defaultLayout: '',
}));
app.set('view engine', 'handlebars');
app.set('views', `${__dirname}/../views`);
app.disable('x-powered-by');

router(app);

app.listen(port, (err) => {
  if (err) {
    throw err;
  }
  console.log(`Listening on port ${port}`);
});
