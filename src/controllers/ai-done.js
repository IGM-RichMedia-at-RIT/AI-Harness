// Finished version of ai.js, for reference. The router loads ai.js, not this file,
// so to run it, copy everything here over src/controllers/ai.js.
const Domos = require('../models/domos.js');

// Settings come from .env, so the key never sits in the code.
const BASE_URL = process.env.GCCIS_BASE_URL;
const API_KEY = process.env.GCCIS_API_KEY;
const MODEL = process.env.GCCIS_MODEL || 'qwen3:8b';

// Instructions sent at the top of every request: what the model is for, and how to reply.
const SYSTEM_PROMPT = 'You help manage a list of domos (small characters with a name and an age) '
  + 'for a web app. Use the tools to add or look up domos. Reply in plain text, no Markdown.';

// The tool "menu." The model reads these descriptions; it never sees the real functions.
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

// GET / renders the page and shows which model we're using.
const chatPage = (req, res) => res.render('app', { model: MODEL });

// One request to RIT's GenAI server, in OpenAI's chat format. Returns the model's reply.
const callModel = async (messages) => {
  const response = await fetch(`${BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${API_KEY}`, // the key says who's asking
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...messages], // instructions, then the conversation
      tools, // the menu (Pass 3)
      reasoning_effort: 'none', // skip the model's thinking step, so it answers fast
    }),
  });

  if (!response.ok) { // 401 = bad key, 429 = too many requests, and so on
    const error = new Error(await response.text());
    error.status = response.status;
    throw error;
  }

  const json = await response.json();
  return json.choices[0].message; // { role, content }, plus tool_calls if it wants a tool
};

// Runs ONE tool by name. The model only sends a name; our code decides what it means.
const runTool = (name, args) => {
  if (name === 'addDomo') return Domos.addDomo(args);
  if (name === 'listDomos') return Domos.listDomos();
  return { error: `No tool named ${name}` };
};

// Runs every tool request the model sent. Returns one "tool" message per request.
const runToolCalls = (toolCalls) => {
  const results = [];
  for (const call of toolCalls) {
    const args = JSON.parse(call.function.arguments); // arguments arrive as a string of JSON
    const result = runTool(call.function.name, args); // run the real function
    console.log(`ran ${call.function.name}`, args);
    // tool_call_id ties each result to the request it answers
    results.push({ role: 'tool', tool_call_id: call.id, content: JSON.stringify(result) });
  }
  return results;
};

// POST /chat: the harness. Call the model, run any tools it asks for, send back the results, repeat.
const chat = async (req, res) => {
  const history = [...req.body.messages]; // a copy of the whole conversation the browser sent
  const steps = []; // the tool calls, so the page can show them

  try {
    for (let round = 1; round <= 5; round += 1) { // one call per round; 5 is just a safety cap
      const reply = await callModel(history);
      history.push(reply); // its reply (or its tool request) joins the conversation

      if (!reply.tool_calls) { // no tool requests means this is its final answer
        return res.json({ reply: reply.content, steps });
      }

      reply.tool_calls.forEach((call) => steps.push(`${call.function.name}(${call.function.arguments})`));
      history.push(...runToolCalls(reply.tool_calls)); // run them, add the results, go around again
    }
    return res.json({ reply: 'Stopped after 5 rounds of tool calls.', steps });
  } catch (err) {
    console.log(err.status, err.message);
    return res.status(err.status || 500).json({ error: err.message }); // errors go back as JSON the page can show
  }
};

module.exports = { chatPage, chat };
