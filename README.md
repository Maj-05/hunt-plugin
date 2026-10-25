# Hunt Plugin Public Edition

这是一个独立运行的 Hunt: Showdown 1896 玩家战绩查询工具。

它基于原有的 `hunt-plugin` 逻辑，去掉了云崽（Yunzai）插件依赖，改成可直接在 Node.js 环境中运行的公开项目。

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

- `http://localhost:3000/api/player?name=xxx`
- `http://localhost:3000/api/leaderboard`
- `http://localhost:3000/health`

## API 说明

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
