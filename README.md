# 订单管理测试页面

## 启动方式

### 后端

```bash
node server.js
```

服务启动在 `http://localhost:11451`，提供：
- `GET /api/orders` — 订单查询接口
- `/` — 前端页面

### 前端

无需单独启动，浏览器直接访问：

```
http://localhost:11451
```

## 接口说明

**GET /api/orders**

| 参数     | 类型   | 必填 | 说明         |
|----------|--------|------|--------------|
| name     | string | 否   | 订单名称（模糊匹配） |
| id       | string | 否   | 订单ID（模糊匹配）   |
| user     | string | 否   | 下单人（模糊匹配）   |
| date     | string | 否   | 下单时间（精确匹配，格式 YYYY-MM-DD） |

不传参数则返回全部数据。

返回示例：

```json
{
  "data": [
    {
      "id": "ORD20240001",
      "name": "MacBook Pro 16寸",
      "user": "张三",
      "amount": 18999.00,
      "status": "paid",
      "time": "2024-12-01"
    }
  ],
  "total": 1
}
```
