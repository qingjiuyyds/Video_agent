# VideoGenAgent 项目结构

这份文档描述当前仓库中的主要目录、核心文件以及它们各自的职责。

## 根目录结构

```text
E:\agent_design
|-- README.md
|-- start_web.sh
|-- src/
|-- web/
`-- docs/
```

## `src/`

核心 Python 逻辑，负责分镜解析、Prompt 生成和接口调用。

```text
src/
|-- __init__.py
|-- intent_parser.py
|-- prompt_optimizer.py
|-- qwen_image_client.py
|-- video_agent.py
`-- wan_video_client.py
```

### 主要文件说明

- `intent_parser.py`
  负责把用户输入拆成结构化分镜数据，例如风格、情绪、镜头文本、镜头运动。

- `prompt_optimizer.py`
  根据镜头内容和目标模型，生成更适合出图和出视频的 Prompt。

- `qwen_image_client.py`
  调用 DashScope 的 Qwen Image 接口生成图片。

- `wan_video_client.py`
  调用 DashScope 的 Wan 图生视频接口生成单镜头视频。

- `video_agent.py`
  提供命令行入口，串起分镜解析、Prompt 生成、可选出图，以及 `storyboard.json` 导出。

## `web/`

Web 端实现，基于 Flask 提供可视化工作台。

```text
web/
|-- app.py
|-- README.md
|-- requirements.txt
|-- UI_UPGRADE.md
|-- outputs/
|-- static/
`-- templates/
```

### 主要文件说明

- `app.py`
  Web 服务入口，提供解析、出图、图生视频、成片合成等 API。

- `static/js/app.js`
  前端状态管理、交互逻辑、接口调用与渲染。

- `static/css/style.css`
  页面样式。

- `templates/index.html`
  Web 界面模板。

- `outputs/`
  Web 服务运行时生成的任务文件、中间文件和成片结果。

## `docs/`

项目文档目录。

```text
docs/
|-- PROJECT_STRUCTURE.md
|-- QUICKSTART.md
|-- QWEN_IMAGE_API.md
|-- SUMMARY.md
|-- UI_PREVIEW.md
|-- WEB_ARCHITECTURE.md
`-- design.md
```

### 主要文件说明

- `QUICKSTART.md`
  当前仓库的快速上手说明。

- `WEB_ARCHITECTURE.md`
  当前 Web 工作流、接口与运行方式说明。

- `QWEN_IMAGE_API.md`
  Qwen Image 相关接口和使用说明。

- `SUMMARY.md`
  当前项目能力总结。

- `design.md`
  历史设计草稿与参考资料，不代表当前代码实现。

## 数据流概览

```text
用户输入描述
  -> IntentParser 解析分镜
  -> PromptOptimizer 生成图片 Prompt / 运动 Prompt
  -> QwenImageClient 生成镜头图片
  -> WanVideoClient 生成镜头视频
  -> Flask + FFmpeg 合成最终视频
```

## 输出内容

项目运行过程中常见输出包括：

- 结构化分镜数据
- 分镜图片 URL
- 单镜头视频 URL
- 合成任务状态文件
- 最终视频文件

## Key 配置相关位置

如果你需要配置真实能力，主要关注这些位置：

- 环境变量：`DASHSCOPE_API_KEY`
- Web 服务入口：`web/app.py`
- 图片接口客户端：`src/qwen_image_client.py`
- 视频接口客户端：`src/wan_video_client.py`

推荐始终通过环境变量配置真实 Key，而不是把 Key 写入代码或文档。

## 一句话总结

这是一个围绕“文本描述 -> 分镜 -> 出图 -> 图生视频 -> 成片合成”组织起来的 AI 视频生成项目结构。
