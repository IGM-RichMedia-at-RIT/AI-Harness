// The whole conversation lives here, in the browser, and gets sent with every request.
const messages = [];

const addBubble = (kind, text) => {
  const log = document.getElementById('log');
  const bubble = document.createElement('div');
  bubble.className = `bubble ${kind}`;
  bubble.textContent = text;
  log.appendChild(bubble);
  log.scrollTop = log.scrollHeight;
  return bubble;
};

const showDomos = (domos) => {
  const list = document.getElementById('domoList');
  list.innerHTML = '';
  domos.forEach((domo) => {
    const li = document.createElement('li');
    li.textContent = `${domo.name}, age ${domo.age}`;
    list.appendChild(li);
  });
};

const loadDomos = async () => {
  const response = await fetch('/domos');
  const data = await response.json();
  showDomos(data.domos);
};

const sendMessage = async (e) => {
  e.preventDefault();
  const input = document.getElementById('message');
  const button = document.getElementById('sendButton');
  const text = input.value.trim();
  if (!text) return;

  input.value = '';
  messages.push({ role: 'user', content: text });
  addBubble('user', text);
  const thinking = addBubble('thinking', 'Thinking...');
  button.disabled = true;

  try {
    const response = await fetch('/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages }),
    });
    const data = await response.json();
    thinking.remove();

    if (!response.ok) {
      messages.pop();
      const why = response.status === 429
        ? 'The server is busy (too many requests). Wait a few seconds and try again.'
        : `Error ${response.status}: ${data.error}`;
      addBubble('error', why);
      return;
    }

    (data.steps || []).forEach((step) => addBubble('tool', `tool call: ${step}`));
    addBubble('assistant', data.reply);
    messages.push({ role: 'assistant', content: data.reply });
  } catch (err) {
    thinking.remove();
    messages.pop();
    addBubble('error', `Could not reach the server: ${err.message}`);
  } finally {
    button.disabled = false;
    input.focus();
    loadDomos();
  }
};

const reset = async () => {
  await fetch('/reset', { method: 'POST' });
  messages.length = 0;
  document.getElementById('log').innerHTML = '';
  loadDomos();
};

const init = () => {
  document.getElementById('chatForm').addEventListener('submit', sendMessage);
  document.getElementById('resetButton').addEventListener('click', reset);
  document.getElementById('message').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) sendMessage(e);
  });
  loadDomos();
};

window.onload = init;
