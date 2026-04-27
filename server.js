const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = 11451;
const API_TOKEN = "test-token-abc123";
const MOCK_ACCOUNTS = [
  { username: "admin", password: "admin123" },
];

const MOCK_USERS = [
  { id: "USR001", name: "张三", email: "zhangsan@example.com", phone: "13800001111", address: "北京市朝阳区建国路88号", role: "admin", registeredAt: "2024-01-15" },
  { id: "USR002", name: "李四", email: "lisi@example.com", phone: "13800002222", address: "上海市浦东新区陆家嘴路100号", role: "user", registeredAt: "2024-02-20" },
  { id: "USR003", name: "王五", email: "wangwu@example.com", phone: "13800003333", address: "广州市天河区天河路200号", role: "user", registeredAt: "2024-03-10" },
  { id: "USR004", name: "赵六", email: "zhaoliu@example.com", phone: "13800004444", address: "深圳市南山区科技路300号", role: "user", registeredAt: "2024-04-05" },
  { id: "USR005", name: "孙七", email: "sunqi@example.com", phone: "13800005555", address: "杭州市西湖区文三路400号", role: "vip", registeredAt: "2024-05-18" },
  { id: "USR006", name: "周八", email: "zhouba@example.com", phone: "13800006666", address: "成都市武侯区天府大道500号", role: "user", registeredAt: "2024-06-22" },
  { id: "USR007", name: "吴九", email: "wujiu@example.com", phone: "13800007777", address: "南京市鼓楼区中山路600号", role: "vip", registeredAt: "2024-07-30" },
  { id: "USR008", name: "郑十", email: "zhengshi@example.com", phone: "13800008888", address: "武汉市洪山区珞瑜路700号", role: "user", registeredAt: "2024-08-14" },
  { id: "USR009", name: "钱一", email: "qianyi@example.com", phone: "13800009999", address: "西安市雁塔区高新路800号", role: "admin", registeredAt: "2024-09-01" },
  { id: "USR010", name: "陈二", email: "chener@example.com", phone: "13800010000", address: "重庆市渝中区解放碑路900号", role: "user", registeredAt: "2024-10-11" },
];

const MOCK_ORDERS = [
  { id: "ORD20240001", name: "MacBook Pro 16寸", user: "张三", amount: 18999.00, status: "paid", time: "2024-12-01" },
  { id: "ORD20240002", name: "iPhone 15 Pro Max", user: "李四", amount: 9999.00, status: "shipped", time: "2024-12-02" },
  { id: "ORD20240003", name: "AirPods Pro 2", user: "王五", amount: 1899.00, status: "paid", time: "2024-12-03" },
  { id: "ORD20240004", name: "iPad Air", user: "赵六", amount: 4799.00, status: "pending", time: "2024-12-04" },
  { id: "ORD20240005", name: "Apple Watch Ultra", user: "张三", amount: 5999.00, status: "paid", time: "2024-12-05" },
  { id: "ORD20240006", name: "iMac 24寸", user: "孙七", amount: 9999.00, status: "cancelled", time: "2024-12-06" },
  { id: "ORD20240007", name: "MacBook Air 15寸", user: "周八", amount: 10499.00, status: "shipped", time: "2024-12-07" },
  { id: "ORD20240008", name: "Magic Keyboard", user: "李四", amount: 699.00, status: "paid", time: "2024-12-08" },
  { id: "ORD20240009", name: "Studio Display", user: "吴九", amount: 11499.00, status: "pending", time: "2024-12-09" },
  { id: "ORD20240010", name: "Mac Mini M2", user: "王五", amount: 4499.00, status: "paid", time: "2024-12-10" },
  { id: "ORD20240011", name: "HomePod 2", user: "郑十", amount: 2299.00, status: "shipped", time: "2024-12-11" },
  { id: "ORD20240012", name: "Apple TV 4K", user: "张三", amount: 1499.00, status: "paid", time: "2024-12-12" },
  { id: "ORD20240013", name: "Mac Pro", user: "钱一", amount: 55999.00, status: "pending", time: "2024-12-13" },
  { id: "ORD20240014", name: "Pro Display XDR", user: "孙七", amount: 39999.00, status: "cancelled", time: "2024-12-14" },
  { id: "ORD20240015", name: "AirTag 4件装", user: "周八", amount: 779.00, status: "paid", time: "2024-12-15" },
];

function readBody(req) {
  return new Promise((resolve) => {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => resolve(body));
  });
}

function parseQuery(url) {
  const queryStr = url.split("?")[1] || "";
  const params = {};
  queryStr.split("&").forEach((pair) => {
    const [key, val] = pair.split("=");
    if (key) params[decodeURIComponent(key)] = decodeURIComponent(val || "");
  });
  return params;
}

function json(res, data, statusCode = 200) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
  });
  res.end(JSON.stringify(data));
}

const server = http.createServer(async (req, res) => {
  const { method, url } = req;

  // CORS preflight
  if (method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    });
    res.end();
    return;
  }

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

  // Token verification for all API routes (except login)
  if (url.startsWith("/api/") && url !== "/api/login") {
    const authHeader = req.headers["authorization"] || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;
    if (token !== API_TOKEN) {
      json(res, { error: "Unauthorized", message: "无效或缺失的 Token" }, 401);
      return;
    }
  }

  // API: query users
  if (url.startsWith("/api/users")) {
    const params = parseQuery(url);
    let results = [...MOCK_USERS];

    if (params.name) {
      results = results.filter((u) => u.name.includes(params.name));
    }
    if (params.id) {
      results = results.filter((u) => u.id.includes(params.id));
    }
    if (params.role) {
      results = results.filter((u) => u.role === params.role);
    }

    setTimeout(() => {
      json(res, { data: results, total: results.length });
    }, 300);
    return;
  }

  // API: query orders
  if (url.startsWith("/api/orders")) {
    const params = parseQuery(url);
    let results = [...MOCK_ORDERS];

    if (params.name) {
      results = results.filter((o) => o.name.includes(params.name));
    }
    if (params.id) {
      results = results.filter((o) => o.id.includes(params.id));
    }
    if (params.user) {
      results = results.filter((o) => o.user.includes(params.user));
    }
    if (params.date) {
      results = results.filter((o) => o.time === params.date);
    }

    // Simulate 300ms latency
    setTimeout(() => {
      json(res, { data: results, total: results.length });
    }, 300);
    return;
  }

  // Serve static files
  let filePath = url === "/" ? "/index.html" : url === "/users" ? "/users.html" : url;
  const ext = path.extname(filePath);
  const mimeTypes = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
  };

  filePath = path.join(__dirname, filePath);
  fs.readFile(filePath, (err, data) => {
    if (err) {
      json(res, { error: "Not Found" }, 404);
      return;
    }
    res.writeHead(200, { "Content-Type": mimeTypes[ext] || "text/plain" });
    res.end(data);
  });
});

server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
