# orca-demo-web

任务看板前端，配合 [orca-demo-api](../orca-demo-api) 使用。纯静态资源 + 一个极简静态服务器。

## 启动

```bash
node server.js
```

打开 `http://localhost:3000`。

> 需要同时启动 `orca-demo-api`（默认 `http://localhost:3001`）。若前后端不在同一台机器，在浏览器控制台设置后端地址：
>
> ```js
> localStorage.setItem('apiBase', 'http://你的地址:3001')
> ```
>
> 然后刷新页面。

## 结构

```
public/
  index.html   三列看板骨架
  styles.css   样式（亮色主题）
  app.js       渲染与 API 交互
server.js      静态文件服务器
```

## 功能

- 三列看板：待办 / 进行中 / 已完成
- 新建任务、切换状态、删除
- 右上角连接状态指示（连不上后端会变红并显示原因）
- 每 15 秒自动拉取一次，便于观察另一个仓库的改动即时生效

## 测试

```bash
node --test
```

覆盖静态资源服务、404 处理，以及路径穿越防护（`/../server.js` 会被拒绝）。
