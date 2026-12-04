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
      tools, 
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

const runToolCalls = (toolCalls) => {
  const results = [];
  for (const call of toolCalls) {
    const args = JSON.parse(call.function.arguments);
    const result = runTool(call.function.name, args);
    console.log(`ran ${call.function.name}`, args);
    results.push({ role: 'tool', tool_call_id: call.id, content: JSON.stringify(result) });
  }
  return results;
};



const chat = async (req, res) => {
  //return res.json({ reply: 'The server got your message, but nothing is wired up yet.' });

  const history = [...req.body.messages];
  
  try{

    for(let round = 1; round <= 5; round+=1){

      const reply = await callModel(history);
      history.push(reply);

      if(!reply.tool_calls){
        return res.json({reply: reply.content});

      }

      history.push(...runToolCalls(reply.tool_calls)  );

    }

    return res.json({reply: 'Stopped after 5 rounds of tool calls.'});


  }catch{
    return res.status(err.status || 500).json({error:err.message});

  }
  
  

  


};

module.exports = { chatPage, chat };
