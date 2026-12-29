# Hunt Plugin Public Edition

这是一个独立运行的 Hunt: Showdown 1896 玩家战绩查询工具。

可直接在 Node.js 环境中运行的公开项目。

## 功能

- 按玩家名或 SteamID 查询猎人战绩
- 查询 MMR 排行榜前十
- 支持命令行直接使用
- 支持 HTTP API 形式部署
- 不依赖 QQ 机器人框架

## 直接运行

```bash
npm install
node index.js "玩家名字"
# 或
node index.js player "玩家名字"
# 或
node index.js leaderboard
# 或启动本地 API 服务
node index.js server
```

示例：

```bash
node index.js "Bowie"
node index.js player "SteamID 或 玩家名"
node index.js leaderboard
```

启动本地服务后，访问：

- `http://127.0.0.1:3000/api/player?name=xxx`
- `http://127.0.0.1:3000/api/leaderboard`
- `http://127.0.0.1:3000/health`

## API 说明

默认仅监听 `127.0.0.1`。端口按命令行、`PORT`、默认值 3000 的顺序选择，仅接受 1–65535 的十进制整数。需要对外监听时可显式设置 `HUNT_HOST`（如 `HUNT_HOST=0.0.0.0 node index.js server 3000`）。服务无鉴权，请限制网络访问。

玩家查询也支持 `q`。参数缺失或全为空白返回 400，未知路径返回 404，不支持的方法返回 405，上游查询异常返回 502。运行 `npm test` 使用模拟数据离线测试。

### GET /api/player?name=xxx

返回查询结果，字段包括：

- name
- steam_id
- mmr
- kda
- kd
- kills
- deaths
- bounty
- hours
- archetype
- rank
- url

### GET /api/leaderboard

返回前十排行榜数据。

## 数据来源

本项目数据来自第三方站点：

- `https://bayouledger.com/zh`

仅供查询参考，不构成官方数据来源。

## 说明

- 该站点存在反爬与页面结构变化风险，解析逻辑可能需要随时调整。
- 本项目保留了原始抓取逻辑，适合个人使用、私有部署或公开演示。

## 许可证

MIT
