# VideoGenAgent Web

这是项目的 Web 端说明文档。Web 端基于 Flask 提供一个可视化工作台，用来串起分镜解析、Prompt 优化、图片生成、图生视频和最终成片合成。

## Web 端能做什么

- 输入一段视频描述并生成分镜
- 查看每个镜头的图片 Prompt 和运动 Prompt
- 调用 Qwen Image 生成分镜图
- 调用 Wan 图生视频生成单镜头视频
- 将多个镜头视频合成为最终视频
- 导出当前分镜和流程数据

## 快速开始

### 1. 安装依赖

```bash
cd web
pip install -r requirements.txt
```

### 2. 配置 Key

如果你希望调用真实的图片和视频接口，需要先配置 `DASHSCOPE_API_KEY`。

#### macOS / Linux

```bash
export DASHSCOPE_API_KEY="sk-你的Key"
```

#### Windows PowerShell

```powershell
$env:DASHSCOPE_API_KEY="sk-你的Key"
```

### 3. 启动服务

在 `web` 目录下启动：

```bash
python app.py
```

或者从项目根目录启动：

```bash
python web/app.py
```

### 4. 打开页面

浏览器访问：`http://localhost:5000`

## 配置说明

页面中主要会用到这些配置项：

- 图片模型：用于分镜图生成
- 视频模型：用于图生视频
- 图片尺寸：控制分镜图尺寸
- API Key：可临时输入用于调试，但更推荐使用服务端环境变量

推荐做法：

- 日常使用优先配置环境变量
- 不要把真实 Key 写进代码、文档或截图
- 不要把真实 Key 提交到仓库

补充说明：

- 前端输入框中的 Key 适合临时测试
- 当前前端不会再把输入的 Key 持久化保存到浏览器本地存储

## 统一 Provider 协议

Web 端和后端现在使用统一的 provider 调用字段：

- `provider`
- `api_key`
- `base_url`
- `model`

目前 provider 规划包括：

- `dashscope`
- `openai`
- `gemini`
- `anthropic`
- `openai-compatible`

当前实现状态：

- `dashscope` 已落地图片生成和图生视频能力
- 其他 provider 已进入协议层，但仍是预留状态，尚未完成真实图片/视频适配

## 使用流程

### 1. 输入视频描述

例如：

```text
一个赛博朋克风格的城市夜景，霓虹闪烁，飞行汽车穿梭其中，
镜头从高空俯冲到街道，再切到近景展示雨夜中的人群。
```

### 2. 生成分镜

系统会尝试：

- 识别风格
- 拆分镜头
- 生成每个镜头的基础时长
- 生成每个镜头的图片 Prompt 和运动 Prompt

### 3. 生成图片

当 Key 配置正确时，可以为每个镜头调用真实图片生成接口。

### 4. 生成视频

基于已生成的分镜图，为每个镜头调用图生视频接口。

### 5. 合成成片

如果系统可用 `ffmpeg`，就可以把多个镜头合成为最终视频。

## Key 配置排查

如果你已经设置了 `DASHSCOPE_API_KEY`，但页面仍然无法调用真实接口，可以按下面顺序检查：

1. 确认启动服务的终端里已经设置了环境变量
2. 确认启动服务后没有出现缺少 `DASHSCOPE_API_KEY` 的提示
3. 确认 Key 有效且账户接口权限正常
4. 确认网络可以访问 DashScope 接口

## API 概览

### `GET /`

返回 Web 首页。

### `GET /api/config`

返回当前服务可用配置，例如：

- 是否已配置服务端 Key
- 可选图片模型
- 可选图片尺寸

### `POST /api/parse`

解析用户输入，返回结构化分镜结果。

请求示例：

```json
{
  "prompt": "一段视频描述文本"
}
```

### `POST /api/optimize`

根据镜头和风格生成更适合模型的图片 Prompt 与运动 Prompt。

### `POST /api/image/generate`

为单个镜头生成图片。

请求参数通常包括：

- `prompt`
- `model`
- `size`
- `api_key`
- `shot_index`

### `POST /api/video/generate`

为单个镜头生成视频。

请求参数通常包括：

- `prompt`
- `img_url`
- `model`
- `duration`
- `api_key`
- `shot_index`

### `POST /api/video/compose`

把多个镜头视频合成为最终成片。

### `GET /api/video/compose/<task_id>`

查询合成任务状态。

## 目录结构

```text
web/
|-- app.py
|-- README.md
|-- requirements.txt
|-- UI_UPGRADE.md
|-- static/
|   |-- css/
|   `-- js/
`-- templates/
    `-- index.html
```

## 常见问题

### 服务启动失败

请检查：

- 是否已安装 `web/requirements.txt` 中的依赖
- 端口 `5000` 是否被占用
- Python 版本和依赖环境是否正常

### 图片生成失败

请检查：

- `DASHSCOPE_API_KEY` 是否已正确配置
- 图片模型和尺寸是否有效
- 网络是否可访问外部接口

### 视频生成失败

请检查：

- 是否已经成功生成对应镜头图片
- Key 和账户权限是否正常
- 外部视频生成接口是否可用

### 合成失败

请检查：

- 系统是否安装 `ffmpeg`
- 各镜头视频是否已经生成完成
- 输入视频文件是否能正常访问

## 技术栈

- 后端：Flask
- 前端：HTML / CSS / JavaScript
- 媒体处理：FFmpeg
- 外部能力：DashScope Qwen Image、Wan 图生视频

## 一句话总结

让视频创意从一句描述出发，依次走完分镜、出图、图生视频与最终合成。
