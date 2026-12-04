/**
 * Task board client.
 *
 * Talks to orca-demo-api over plain fetch. The API base is resolved from
 * localStorage so you can point the board at a local or deployed backend
 * without rebuilding anything.
 */

const API_BASE =
  localStorage.getItem('apiBase') ?? 'http://localhost:3001';

const STATUS_LABEL = {
  open: '待办',
  in_progress: '进行中',
  done: '已完成',
};

/** Tasks currently rendered, keyed by id. */
let tasks = [];

const statusEl = document.getElementById('conn-status');
const boardEl = document.getElementById('board');
const composerEl = document.getElementById('composer');
const titleEl = document.getElementById('title');
const filterEl = document.getElementById('status-filter');

function setConnection(state, text) {
  statusEl.dataset.state = state;
  statusEl.textContent = text;
}

async function api(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'content-type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `HTTP ${res.status}`);
  }
  return res.status === 204 ? null : res.json();
}

async function load() {
  try {
    tasks = await api('/tasks');
    setConnection('online', `已连接 ${new URL(API_BASE).host}`);
    render();
  } catch (err) {
    setConnection('offline', `连接失败：${err.message}`);
  }
}

function render() {
  const visibleStatuses = filterEl.value === '' ? Object.keys(STATUS_LABEL) : [filterEl.value];
  for (const column of boardEl.querySelectorAll('[data-status]')) {
    column.hidden = !visibleStatuses.includes(column.dataset.status);
  }

  const grouped = { open: [], in_progress: [], done: [] };
  for (const task of tasks) {
    (grouped[task.status] ?? grouped.open).push(task);
  }

  for (const status of Object.keys(grouped)) {
    const list = boardEl.querySelector(`[data-list="${status}"]`);
    const counter = boardEl.querySelector(`[data-count="${status}"]`);
    counter.textContent = String(grouped[status].length);
    list.replaceChildren(...grouped[status].map(card));
    if (grouped[status].length === 0) {
      const empty = document.createElement('li');
      empty.className = 'empty';
      empty.textContent = '暂无任务';
      list.append(empty);
    }
  }
}

/**
 * Build a card element for one task.
 * @param {{ id: string, title: string, status: 'open'|'in_progress'|'done' }} task
 */
function card(task) {
  const li = document.createElement('li');
  li.className = 'card';

  const title = document.createElement('p');
  title.className = 'card-title';
  title.textContent = task.title;

  const actions = document.createElement('div');
  actions.className = 'card-actions';

  for (const next of Object.keys(STATUS_LABEL)) {
    if (next === task.status) continue;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = `→ ${STATUS_LABEL[next]}`;
    btn.addEventListener('click', () => moveTask(task.id, next));
    actions.append(btn);
  }

  const del = document.createElement('button');
  del.type = 'button';
  del.textContent = '删除';
  del.addEventListener('click', () => removeTask(task.id));
  actions.append(del);

  li.append(title, actions);
  return li;
}

async function moveTask(id, status) {
  try {
    const updated = await api(`/tasks/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    tasks = tasks.map((t) => (t.id === id ? updated : t));
    render();
  } catch (err) {
    setConnection('offline', `更新失败：${err.message}`);
  }
}

async function removeTask(id) {
  try {
    await api(`/tasks/${id}`, { method: 'DELETE' });
    tasks = tasks.filter((t) => t.id !== id);
    render();
  } catch (err) {
    setConnection('offline', `删除失败：${err.message}`);
  }
}

composerEl.addEventListener('submit', async (event) => {
  event.preventDefault();
  const title = titleEl.value.trim();
  if (!title) return;
  try {
    const created = await api('/tasks', {
      method: 'POST',
      body: JSON.stringify({ title }),
    });
    tasks.push(created);
    titleEl.value = '';
    render();
  } catch (err) {
    setConnection('offline', `创建失败：${err.message}`);
  }
});

filterEl.addEventListener('change', render);

load();
setInterval(load, 15_000);
