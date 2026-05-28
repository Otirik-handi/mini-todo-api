import { Router } from '../router';
import { sendJSON } from '../utils/response';
import { validate } from '../utils/validator';
// ============ 数据 & 路由 ============
const router = new Router();

interface Todo {
  id: number;
  title: string;
  completed: boolean;
  priority: number;
  createdAt: string;
  updatedAt?: string;
}
let todos: Todo[] = [];
let nextId = 1;

// 获取所有 TODO
router.get('/api/todos', (req, res) => {
  const { page = 1, limit = 10, order = 'desc', completed, search } = req.query;
  let filtered = [...todos];

  if (search !== undefined) {
    filtered = filtered.filter((todo) => todo.title.includes(String(search)));
  }

  if (completed !== undefined) {
    filtered = filtered.filter((todo) => todo.completed === true);
  }

  const pageNum = parseInt(page);
  const pageSize = parseInt(limit);

  if (isNaN(pageNum) || isNaN(pageSize)) {
    return sendJSON(res, 400, { error: '字段page或limit必须是数字' });
  }

  const start = (pageNum - 1) * pageSize;
  const paged = filtered
    .slice(start, start + pageSize)
    .sort((a, b) =>
      order === 'desc' ? a.priority - b.priority : b.priority - a.priority,
    );

  sendJSON(res, 200, {
    data: paged,
    pagination: {
      page: pageNum,
      limit: pageSize,
      total: filtered.length,
      totalPage: Math.ceil(filtered.length / pageSize),
    },
  });
});

// 获取单个 TODO
router.get('/api/todos/:id', (req, res) => {
  const todo = todos.find((t) => t.id === parseInt(req.params.id));
  if (!todo) {
    return sendJSON(res, 404, { error: 'TODO 不存在' });
  }
  sendJSON(res, 200, { data: todo });
});

// 创建 TODO
router.post('/api/todos', (req, res) => {
  const errors = validate(req.body || {}, {
    title: { required: true, type: 'string', minLength: 1 },
  });
  if (errors.length > 0) {
    return sendJSON(res, 400, { error: errors[0] });
  }

  const { title, priority = 3 } = req.body;

  const todo = {
    id: nextId++,
    title: title.trim(),
    completed: false,
    createdAt: new Date().toISOString(),
    priority: Math.min(5, Math.max(1, priority)),
  };
  todos.push(todo);
  sendJSON(res, 201, { data: todo });
});

// 更新 TODO
router.put('/api/todos/:id', (req, res) => {
  const index = todos.findIndex((t) => t.id === parseInt(req.params.id));
  if (index === -1) {
    return sendJSON(res, 404, { error: 'TODO 不存在' });
  }

  const errors = validate(req.body || {}, {
    title: { type: 'string', minLength: 1 },
    completed: { type: 'boolean' },
  });
  if (errors.length > 0) {
    return sendJSON(res, 400, { error: errors[0] });
  }

  if (req.body.title !== undefined) todos[index].title = req.body.title.trim();
  if (req.body.completed !== undefined)
    todos[index].completed = req.body.completed;
  if (req.body.priority !== undefined) {
    const priority = parseInt(req.body.priority);
    if (isNaN(priority)) {
      return sendJSON(res, 400, { error: 'priority 必须是 number 类型' });
    } else {
      todos[index].priority = Math.min(5, Math.max(1, priority));
    }
  }
  todos[index].updatedAt = new Date().toISOString();

  sendJSON(res, 200, { data: todos[index] });
});

// 删除 TODO
router.delete('/api/todos/:id', (req, res) => {
  const index = todos.findIndex((t) => t.id === parseInt(req.params.id));
  if (index === -1) {
    return sendJSON(res, 404, { error: 'TODO 不存在' });
  }
  todos.splice(index, 1);
  sendJSON(res, 204);
});

router.delete('/api/todos', (req, res) => {
  const { ids } = req.body;

  if (ids === undefined) {
    return sendJSON(res, 400, { error: 'ids数组不存在' });
  }

  if (ids.length === 0) {
    return sendJSON(res, 400, { error: 'ids数组长度不能为0' });
  }

  if (ids.some((val: any) => typeof val !== 'number')) {
    return sendJSON(res, 400, { error: 'ids数字每个元素的类型必须是number' });
  }

  if (ids.length === todos.length) {
    todos = [];
  } else {
    todos = todos.filter((todo) => !ids.includes(todo.id));
  }

  sendJSON(res, 204);
});

export default router;
