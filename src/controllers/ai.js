const Domos = require('../models/domos.js');

const BASE_URL = process.env.GCCIS_BASE_URL;
const API_KEY = process.env.GCCIS_API_KEY;
const MODEL = process.env.GCCIS_MODEL || 'qwen3:8b';

const SYSTEM_PROMPT = 'You help manage a list of domos (small characters with a name and an age) '
  + 'for a web app. Use the tools to add or look up domos. Reply in plain text, no Markdown.';

// The functions the model is allowed to ask for. Same format OpenAI uses.
// eslint-disable-next-line no-unused-vars -- used in pass 3
const tools = [
  {
    type: 'function',
    function: {
      name: 'addDomo',
      description: 'Add one domo to the list on the page',
      parameters: {
        type: 'object',
        properties: { name: { type: 'string' }, age: { type: 'number' } },
        required: ['name', 'age'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'listDomos',
      description: 'Get every domo currently on the page',
      parameters: { type: 'object', properties: {} },
    },
  },
];

const chatPage = (req, res) => res.render('app', { model: MODEL });

// One request to RIT's GenAI server. Plain fetch, same as any API this semester.
// eslint-disable-next-line no-unused-vars -- used in pass 1
const callModel = async (messages) => {
  const response = await fetch(`${BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...messages],
      // tools, (pass 3)
      reasoning_effort: 'none',
    }),
  });

  if (!response.ok) {
    const error = new Error(await response.text());
    error.status = response.status;
    throw error;
  }

  const json = await response.json();
  return json.choices[0].message;
};

// The model asks for a tool by name; our code decides what that means.
// eslint-disable-next-line no-unused-vars -- used in pass 3
const runTool = (name, args) => {
  if (name === 'addDomo') return Domos.addDomo(args);
  if (name === 'listDomos') return Domos.listDomos();
  return { error: `No tool named ${name}` };
};

// ---- Typed in class from here down ----

const chat = async (req, res) => {
  return res.json({ reply: 'The server got your message, but nothing is wired up yet.' });
};

module.exports = { chatPage, chat };
