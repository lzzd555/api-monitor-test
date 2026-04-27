# 登录认证改造设计

## 背景

当前项目使用手动输入 Token 的方式做 API 认证，体验不好。改为登录表单方式：用户输入账号密码获取 Token，后续请求自动携带。

## 后端

### 新增硬编码账号

| 字段   | 值         |
|--------|-----------|
| 用户名 | admin      |
| 密码   | admin123   |

### 新增 `POST /api/login` 接口

- 请求体：`{ "username": "admin", "password": "admin123" }`
- 成功（200）：`{ "token": "test-token-abc123" }`
- 失败（401）：`{ "error": "用户名或密码错误" }`

### 现有 API 校验不变

所有 `/api/` 路由（orders、users）继续通过 `Authorization: Bearer <token>` 校验，token 值保持 `test-token-abc123`。

## 前端

### 登录弹窗

- 未登录时显示全屏半透明遮罩 + 居中登录弹窗，阻止页面操作
- 弹窗包含：用户名输入框、密码输入框、登录按钮、错误提示区域
- 两个页面（index.html、users.html）共用相同的登录弹窗逻辑

### 登录流程

1. 页面加载 → 检查 `localStorage` 是否有 token
2. 有 token → 直接请求数据；无 token → 显示登录弹窗
3. 用户提交登录 → `POST /api/login` 获取 token → 存入 `localStorage`
4. 登录成功 → 关闭弹窗，加载数据
5. API 返回 401 → 清除 token，重新弹出登录框

### 共享状态

两个页面通过 `localStorage` 共享 token，在任一页面登录后，另一页面刷新即可复用。

## 不做的事情

- 不做注册、忘记密码
- 不做 token 过期
- 不做登出按钮
