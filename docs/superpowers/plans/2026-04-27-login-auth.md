# 登录认证改造 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将手动填写 Token 的认证方式改为通过账号密码登录获取 Token，未登录时弹出登录弹窗。

**Architecture:** 后端新增 `POST /api/login` 接口验证硬编码账号密码并返回 token；前端移除 Token 输入栏，改为全屏遮罩 + 居中登录弹窗，登录成功后 token 存入 localStorage 自动携带。

**Tech Stack:** Node.js 原生 HTTP server，纯 HTML/CSS/JS 前端，无框架

---

### Task 1: Server — 添加登录接口

**Files:**
- Modify: `server.js`

- [ ] **Step 1: 添加硬编码账号和 POST body 解析**

在 `server.js` 顶部 `API_TOKEN` 常量下方添加账号数据：

```js
const API_TOKEN = "test-token-abc123";
const MOCK_ACCOUNTS = [
  { username: "admin", password: "admin123" },
];
```

在 `parseQuery` 函数上方添加读取 POST body 的辅助函数：

```js
function readBody(req) {
  return new Promise((resolve) => {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => resolve(body));
  });
}
```

- [ ] **Step 2: 添加 POST /api/login 路由**

在 CORS preflight 处理之后、token 校验（`// Token verification for all API routes`）之前，添加登录路由：

```js
  // API: login
  if (method === "POST" && url === "/api/login") {
    const body = JSON.parse(await readBody(req));
    const account = MOCK_ACCOUNTS.find(
      (a) => a.username === body.username && a.password === body.password
    );
    if (!account) {
      json(res, { error: "用户名或密码错误" }, 401);
      return;
    }
    json(res, { token: API_TOKEN });
    return;
  }
```

由于使用了 `await`，需要将 `http.createServer` 的回调改为 `async`：

```js
const server = http.createServer(async (req, res) => {
```

- [ ] **Step 3: 排除 /api/login 的 token 校验**

将现有 token 校验条件从：

```js
  if (url.startsWith("/api/")) {
```

改为：

```js
  if (url.startsWith("/api/") && url !== "/api/login") {
```

- [ ] **Step 4: 手动测试**

```bash
# 测试登录成功
curl -X POST http://localhost:11451/api/login -H "Content-Type: application/json" -d '{"username":"admin","password":"admin123"}'
# 预期: {"token":"test-token-abc123"}

# 测试登录失败
curl -X POST http://localhost:11451/api/login -H "Content-Type: application/json" -d '{"username":"admin","password":"wrong"}'
# 预期: {"error":"用户名或密码错误"}  状态码 401

# 测试不带 token 访问 orders
curl http://localhost:11451/api/orders
# 预期: {"error":"Unauthorized","message":"无效或缺失的 Token"}  状态码 401

# 测试带 token 访问 orders
curl http://localhost:11451/api/orders -H "Authorization: Bearer test-token-abc123"
# 预期: 正常返回订单数据
```

- [ ] **Step 5: Commit**

```bash
git add server.js
git commit -m "feat: add POST /api/login endpoint with hardcoded credentials"
```

---

### Task 2: index.html — 替换 Token 栏为登录弹窗

**Files:**
- Modify: `index.html`

- [ ] **Step 1: 替换 CSS — 移除 token-bar 样式，添加登录弹窗样式**

删除 `.token-bar`、`.token-bar span`、`.token-bar input`、`.token-bar .btn-set`、`.token-status`、`.token-ok`、`.token-none` 这些 CSS 规则。替换为：

```css
        .login-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.4); display: flex; align-items: center; justify-content: center; z-index: 1000; }
        .login-overlay.hidden { display: none; }
        .login-modal { background: #fff; border-radius: 12px; padding: 32px; width: 360px; box-shadow: 0 6px 20px rgba(0,0,0,0.15); }
        .login-modal h2 { font-size: 18px; font-weight: 600; margin-bottom: 24px; text-align: center; color: #1a1a1a; }
        .login-field { margin-bottom: 16px; }
        .login-field label { display: block; font-size: 13px; color: #666; margin-bottom: 6px; font-weight: 500; }
        .login-field input { width: 100%; height: 38px; padding: 0 12px; border: 1px solid #d9d9d9; border-radius: 6px; font-size: 14px; outline: none; }
        .login-field input:focus { border-color: #4096ff; box-shadow: 0 0 0 2px rgba(64,150,255,0.1); }
        .login-btn { width: 100%; height: 40px; background: #4096ff; color: #fff; border: none; border-radius: 6px; font-size: 15px; font-weight: 500; cursor: pointer; margin-top: 8px; }
        .login-btn:hover { background: #1677ff; }
        .login-error { color: #f5222d; font-size: 13px; text-align: center; margin-top: 12px; min-height: 20px; }
```

- [ ] **Step 2: 替换 HTML — 移除 token-bar，添加登录弹窗**

删除 `<div class="token-bar">...</div>` 整块。在 `<body>` 开头（`<div class="container">` 之前）添加：

```html
    <div class="login-overlay" id="loginOverlay">
        <div class="login-modal">
            <h2>系统登录</h2>
            <div class="login-field">
                <label>用户名</label>
                <input type="text" id="loginUsername" placeholder="请输入用户名">
            </div>
            <div class="login-field">
                <label>密码</label>
                <input type="password" id="loginPassword" placeholder="请输入密码">
            </div>
            <button class="login-btn" onclick="handleLogin()">登 录</button>
            <div class="login-error" id="loginError"></div>
        </div>
    </div>
```

- [ ] **Step 3: 替换 JS — 移除 token 逻辑，改为登录逻辑**

删除整个 `<script>` 中的旧 JS，替换为：

```js
        const API_BASE = "/api";

        function getToken() { return localStorage.getItem("api_token") || ""; }
        function setToken(token) { localStorage.setItem("api_token", token); }
        function clearToken() { localStorage.removeItem("api_token"); }
        function isLoggedIn() { return !!getToken(); }

        function showLogin() {
            document.getElementById("loginOverlay").classList.remove("hidden");
            document.getElementById("loginError").textContent = "";
            document.getElementById("loginPassword").value = "";
        }
        function hideLogin() {
            document.getElementById("loginOverlay").classList.add("hidden");
        }

        async function handleLogin() {
            const username = document.getElementById("loginUsername").value.trim();
            const password = document.getElementById("loginPassword").value;
            const errorEl = document.getElementById("loginError");
            errorEl.textContent = "";

            if (!username || !password) {
                errorEl.textContent = "请输入用户名和密码";
                return;
            }

            try {
                const resp = await fetch(`${API_BASE}/login`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ username, password }),
                });
                const data = await resp.json();
                if (resp.ok) {
                    setToken(data.token);
                    hideLogin();
                    searchOrders();
                } else {
                    errorEl.textContent = data.error || "登录失败";
                }
            } catch (e) {
                errorEl.textContent = "网络错误，请重试";
            }
        }

        // Enter key triggers login
        document.getElementById("loginPassword").addEventListener("keydown", (e) => {
            if (e.key === "Enter") handleLogin();
        });
        document.getElementById("loginUsername").addEventListener("keydown", (e) => {
            if (e.key === "Enter") document.getElementById("loginPassword").focus();
        });

        async function apiFetch(url) {
            const token = getToken();
            const resp = await fetch(url, { headers: { "Authorization": `Bearer ${token}` } });
            if (resp.status === 401) {
                clearToken();
                showLogin();
                return null;
            }
            return resp.json();
        }

        const STATUS_MAP = {
            paid: { label: "已支付", cls: "status-paid" },
            pending: { label: "待支付", cls: "status-pending" },
            shipped: { label: "已发货", cls: "status-shipped" },
            cancelled: { label: "已取消", cls: "status-cancelled" },
        };

        async function fetchOrders(params) {
            const query = new URLSearchParams();
            if (params.name) query.set("name", params.name);
            if (params.id) query.set("id", params.id);
            if (params.user) query.set("user", params.user);
            if (params.date) query.set("date", params.date);

            return apiFetch(`${API_BASE}/orders?${query.toString()}`);
        }

        function renderTable(orders) {
            const tbody = document.getElementById("orderTableBody");
            const pagination = document.getElementById("pagination");

            if (orders.length === 0) {
                tbody.innerHTML = '<tr class="empty-row"><td colspan="6">暂无数据</td></tr>';
                pagination.textContent = "";
                return;
            }

            tbody.innerHTML = orders.map(order => {
                const status = STATUS_MAP[order.status];
                return `<tr>
                    <td>${order.id}</td>
                    <td>${order.name}</td>
                    <td>${order.user}</td>
                    <td>&yen;${order.amount.toFixed(2)}</td>
                    <td><span class="status ${status.cls}">${status.label}</span></td>
                    <td>${order.time}</td>
                </tr>`;
            }).join("");

            pagination.textContent = `共 ${orders.length} 条记录`;
        }

        function getSearchParams() {
            return {
                name: document.getElementById("searchName").value.trim(),
                id: document.getElementById("searchId").value.trim(),
                user: document.getElementById("searchUser").value.trim(),
                date: document.getElementById("searchDate").value,
            };
        }

        async function searchOrders() {
            const tbody = document.getElementById("orderTableBody");
            tbody.innerHTML = '<tr><td colspan="6" class="loading">加载中...</td></tr>';

            const params = getSearchParams();
            const result = await fetchOrders(params);
            if (result) renderTable(result.data);
        }

        function resetSearch() {
            document.getElementById("searchName").value = "";
            document.getElementById("searchId").value = "";
            document.getElementById("searchUser").value = "";
            document.getElementById("searchDate").value = "";
            searchOrders();
        }

        // Init
        if (isLoggedIn()) {
            searchOrders();
        } else {
            showLogin();
        }
```

- [ ] **Step 4: 手动测试**

1. 启动服务器 `npm start`
2. 浏览器打开 `http://localhost:11451`
3. 验证：页面显示登录弹窗，背景数据区域不可操作
4. 输入错误密码 → 显示错误提示
5. 输入 `admin` / `admin123` → 弹窗关闭，订单数据加载
6. 刷新页面 → 不再弹登录框，直接加载数据（token 已在 localStorage）

- [ ] **Step 5: Commit**

```bash
git add index.html
git commit -m "feat: replace token input with login modal on orders page"
```

---

### Task 3: users.html — 替换 Token 栏为登录弹窗

**Files:**
- Modify: `users.html`

- [ ] **Step 1: 替换 CSS — 移除 token-bar 样式，添加登录弹窗样式**

与 Task 2 相同的 CSS 变更：删除所有 `.token-bar*`、`.token-status`、`.token-ok`、`.token-none` 规则，替换为：

```css
        .login-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.4); display: flex; align-items: center; justify-content: center; z-index: 1000; }
        .login-overlay.hidden { display: none; }
        .login-modal { background: #fff; border-radius: 12px; padding: 32px; width: 360px; box-shadow: 0 6px 20px rgba(0,0,0,0.15); }
        .login-modal h2 { font-size: 18px; font-weight: 600; margin-bottom: 24px; text-align: center; color: #1a1a1a; }
        .login-field { margin-bottom: 16px; }
        .login-field label { display: block; font-size: 13px; color: #666; margin-bottom: 6px; font-weight: 500; }
        .login-field input { width: 100%; height: 38px; padding: 0 12px; border: 1px solid #d9d9d9; border-radius: 6px; font-size: 14px; outline: none; }
        .login-field input:focus { border-color: #4096ff; box-shadow: 0 0 0 2px rgba(64,150,255,0.1); }
        .login-btn { width: 100%; height: 40px; background: #4096ff; color: #fff; border: none; border-radius: 6px; font-size: 15px; font-weight: 500; cursor: pointer; margin-top: 8px; }
        .login-btn:hover { background: #1677ff; }
        .login-error { color: #f5222d; font-size: 13px; text-align: center; margin-top: 12px; min-height: 20px; }
```

- [ ] **Step 2: 替换 HTML — 移除 token-bar，添加登录弹窗**

删除 `<div class="token-bar">...</div>` 整块。在 `<body>` 开头（`<div class="container">` 之前）添加：

```html
    <div class="login-overlay" id="loginOverlay">
        <div class="login-modal">
            <h2>系统登录</h2>
            <div class="login-field">
                <label>用户名</label>
                <input type="text" id="loginUsername" placeholder="请输入用户名">
            </div>
            <div class="login-field">
                <label>密码</label>
                <input type="password" id="loginPassword" placeholder="请输入密码">
            </div>
            <button class="login-btn" onclick="handleLogin()">登 录</button>
            <div class="login-error" id="loginError"></div>
        </div>
    </div>
```

- [ ] **Step 3: 替换 JS — 移除 token 逻辑，改为登录逻辑**

删除整个 `<script>` 中的旧 JS，替换为：

```js
        const API_BASE = "/api";

        function getToken() { return localStorage.getItem("api_token") || ""; }
        function setToken(token) { localStorage.setItem("api_token", token); }
        function clearToken() { localStorage.removeItem("api_token"); }
        function isLoggedIn() { return !!getToken(); }

        function showLogin() {
            document.getElementById("loginOverlay").classList.remove("hidden");
            document.getElementById("loginError").textContent = "";
            document.getElementById("loginPassword").value = "";
        }
        function hideLogin() {
            document.getElementById("loginOverlay").classList.add("hidden");
        }

        async function handleLogin() {
            const username = document.getElementById("loginUsername").value.trim();
            const password = document.getElementById("loginPassword").value;
            const errorEl = document.getElementById("loginError");
            errorEl.textContent = "";

            if (!username || !password) {
                errorEl.textContent = "请输入用户名和密码";
                return;
            }

            try {
                const resp = await fetch(`${API_BASE}/login`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ username, password }),
                });
                const data = await resp.json();
                if (resp.ok) {
                    setToken(data.token);
                    hideLogin();
                    searchUsers();
                } else {
                    errorEl.textContent = data.error || "登录失败";
                }
            } catch (e) {
                errorEl.textContent = "网络错误，请重试";
            }
        }

        // Enter key triggers login
        document.getElementById("loginPassword").addEventListener("keydown", (e) => {
            if (e.key === "Enter") handleLogin();
        });
        document.getElementById("loginUsername").addEventListener("keydown", (e) => {
            if (e.key === "Enter") document.getElementById("loginPassword").focus();
        });

        async function apiFetch(url) {
            const token = getToken();
            const resp = await fetch(url, { headers: { "Authorization": `Bearer ${token}` } });
            if (resp.status === 401) {
                clearToken();
                showLogin();
                return null;
            }
            return resp.json();
        }

        const ROLE_MAP = {
            admin: { label: "管理员", cls: "role-admin" },
            user: { label: "普通用户", cls: "role-user" },
            vip: { label: "VIP用户", cls: "role-vip" },
        };

        async function fetchUsers(params) {
            const query = new URLSearchParams();
            if (params.name) query.set("name", params.name);
            if (params.id) query.set("id", params.id);
            if (params.role) query.set("role", params.role);

            return apiFetch(`${API_BASE}/users?${query.toString()}`);
        }

        function renderTable(users) {
            const tbody = document.getElementById("userTableBody");
            const pagination = document.getElementById("pagination");

            if (users.length === 0) {
                tbody.innerHTML = '<tr class="empty-row"><td colspan="7">暂无数据</td></tr>';
                pagination.textContent = "";
                return;
            }

            tbody.innerHTML = users.map(user => {
                const role = ROLE_MAP[user.role];
                return `<tr>
                    <td>${user.id}</td>
                    <td>${user.name}</td>
                    <td>${user.email}</td>
                    <td>${user.phone}</td>
                    <td>${user.address}</td>
                    <td><span class="role ${role.cls}">${role.label}</span></td>
                    <td>${user.registeredAt}</td>
                </tr>`;
            }).join("");

            pagination.textContent = `共 ${users.length} 条记录`;
        }

        function getSearchParams() {
            return {
                name: document.getElementById("searchName").value.trim(),
                id: document.getElementById("searchId").value.trim(),
                role: document.getElementById("searchRole").value,
            };
        }

        async function searchUsers() {
            const tbody = document.getElementById("userTableBody");
            tbody.innerHTML = '<tr><td colspan="7" class="loading">加载中...</td></tr>';

            const params = getSearchParams();
            const result = await fetchUsers(params);
            if (result) renderTable(result.data);
        }

        function resetSearch() {
            document.getElementById("searchName").value = "";
            document.getElementById("searchId").value = "";
            document.getElementById("searchRole").value = "";
            searchUsers();
        }

        // Init
        if (isLoggedIn()) {
            searchUsers();
        } else {
            showLogin();
        }
```

- [ ] **Step 4: 手动测试**

1. 浏览器打开 `http://localhost:11451/users`
2. 验证：登录弹窗正常显示
3. 用 `admin` / `admin123` 登录 → 弹窗关闭，用户数据加载
4. 在订单页登录后跳转到用户页 → 不需要再次登录（共享 localStorage token）
5. 在浏览器 DevTools 中清除 localStorage → 刷新后重新弹出登录框

- [ ] **Step 5: Commit**

```bash
git add users.html
git commit -m "feat: replace token input with login modal on users page"
```

---

### Task 4: 端到端验证

- [ ] **Step 1: 完整流程验证**

1. 清除浏览器 localStorage
2. 打开 `http://localhost:11451` → 显示登录弹窗
3. 输入 `admin` / `admin123` → 登录成功，订单数据加载
4. 点击"用户信息"导航 → 用户页直接加载数据，无需再次登录
5. 点击"订单管理"导航 → 订单页直接加载数据
6. 在 DevTools 中删除 `api_token` → 刷新 → 重新弹出登录框
7. 输入错误密码 → 显示"用户名或密码错误"

- [ ] **Step 2: Final commit (if any fixes needed)**

```bash
git add -A
git commit -m "chore: login auth e2e verification complete"
```
