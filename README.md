# VideoGenAgent

VideoGenAgent 是一个独立的 AI 视频生成原型项目，目标是把自然语言描述拆解成分镜，并串起“分镜解析 -> Prompt 优化 -> 图片生成 -> 图生视频 -> 成片合成”这条工作流。

## 项目能做什么

- 根据一段中文或英文描述，自动识别风格、情绪和镜头拆分
- 为每个镜头生成图片 Prompt 和运动 Prompt
- 调用 DashScope 的 Qwen Image 接口生成分镜图
- 调用 DashScope 的 Wan 图生视频接口生成单镜头视频
- 使用 Flask 提供可视化 Web 界面
- 使用 FFmpeg 把多个镜头视频拼接成最终成片

## 当前状态

这是一个可运行的原型，而不是完整商业产品。

- 不配置 API Key 时，可以完成分镜解析和 Prompt 生成
- 配置 `DASHSCOPE_API_KEY` 后，可以调用真实的图片和视频生成接口
- 多镜头合成依赖本机安装 `ffmpeg`
- 仓库内已经存在一些 Web 运行过程中生成的任务文件和示例输出

## 核心流程

1. 用户输入一段视频描述
2. `IntentParser` 识别风格、情绪、镜头数量和镜头文本
3. `PromptOptimizer` 为每个镜头生成图片 Prompt 与运动 Prompt
4. `QwenImageClient` 生成分镜图片
5. `WanVideoClient` 基于图片生成单镜头视频
6. Web 端调用 FFmpeg 将多个镜头拼接成完整视频

## 主要模块

### `src/intent_parser.py`

负责把用户输入拆成结构化分镜数据，输出内容包括：

- `style`
- `mood`
- `shots`
- `original_prompt`

### `src/prompt_optimizer.py`

负责根据镜头内容、风格和目标模型生成更适合出图或出视频的 Prompt。

### `src/video_agent.py`

提供命令行侧的主流程封装，当前重点是：

- 解析输入
- 生成分镜脚本
- 可选调用 Qwen Image 生成图片
- 导出 `storyboard.json`

### `web/app.py`

提供完整的 Flask Web 服务，包括：

- 配置读取
- 分镜解析接口
- Prompt 优化接口
- 图片生成接口
- 单镜头视频生成接口
- 多镜头成片合成接口

## 目录结构

```text
E:\agent_design
|-- README.md
|-- start_web.sh
|-- src
|   |-- __init__.py
|   |-- intent_parser.py
|   |-- prompt_optimizer.py
|   |-- qwen_image_client.py
|   |-- video_agent.py
|   `-- wan_video_client.py
|-- web
|   |-- app.py
|   |-- README.md
|   |-- requirements.txt
|   |-- UI_UPGRADE.md
|   |-- static
|   `-- templates
`-- docs
    |-- PROJECT_STRUCTURE.md
    |-- QUICKSTART.md
    |-- QWEN_IMAGE_API.md
    |-- SUMMARY.md
    |-- UI_PREVIEW.md
    |-- WEB_ARCHITECTURE.md
    `-- design.md
```

## 快速开始

### 方式一：启动 Web 界面

```bash
cd web
pip install -r requirements.txt
python app.py
```

打开浏览器访问 `http://localhost:5000`。

如果你希望调用真实接口，再额外设置环境变量：

```bash
export DASHSCOPE_API_KEY="sk-..."
```

如果要进行多镜头成片合成，请确保系统中可用 `ffmpeg`。

## Key 配置步骤

如果你要启用真实的图片生成和图生视频能力，可以按下面步骤配置 `DASHSCOPE_API_KEY`。

### macOS / Linux

1. 打开终端
2. 设置环境变量

```bash
export DASHSCOPE_API_KEY="sk-你的Key"
```

3. 启动 Web 服务

```bash
cd web
python app.py
```

### Windows PowerShell

1. 打开 PowerShell
2. 在当前会话中设置环境变量

```powershell
$env:DASHSCOPE_API_KEY="sk-你的Key"
```

3. 启动 Web 服务

```powershell
cd web
python app.py
```

### 验证是否生效

启动服务后，如果没有再提示缺少 `DASHSCOPE_API_KEY`，说明配置已经生效。

### 安全建议

- 推荐优先使用服务端环境变量，不要把 Key 写进代码文件
- 不要把真实 Key 提交到仓库、截图、日志或文档中
- 前端输入框只适合临时调试，不建议作为长期保存方式

### 方式二：命令行生成分镜脚本

```bash
cd src
python video_agent.py "一个赛博朋克风格的城市夜景，镜头从高空俯冲到街道"
```

运行后会在当前目录导出 `storyboard.json`。

### 方式三：单独测试分镜解析

```bash
cd src
python intent_parser.py "日出时的山顶，镜头缓慢旋转，随后推进到一朵盛开的野花"
```

## 依赖说明

### Python

- Flask
- flask-cors
- requests

Web 依赖请直接安装 `web/requirements.txt` 中的内容。

### 外部服务

- DashScope / Qwen Image
- DashScope / Wan 图生视频

### 本地工具

- `ffmpeg`
- 可选：`ffprobe`

## 环境变量

### `DASHSCOPE_API_KEY`

用于调用 DashScope 的图片生成和图生视频接口。

未设置时：

- Web 端仍可使用分镜解析和 Prompt 相关能力
- 真实图片生成和真实视频生成接口不可用

## 统一调用协议

为了后续接入更多平台，项目现在统一使用下面这组调用字段：

- `provider`: 提供商标识，例如 `dashscope`、`openai`、`gemini`、`anthropic`
- `api_key`: 当前 provider 对应的 Key
- `base_url`: 可选，自定义兼容网关或代理地址
- `model`: 当前能力对应的模型名

当前状态：

- `dashscope` 已经实现图片生成和图生视频调用
- `openai`、`gemini`、`anthropic`、`openai-compatible` 已补齐协议层
- 这些非 DashScope 平台当前在本项目里仍属于“协议预留”，还没有真实图片/视频适配器

建议的环境变量命名：

- `DASHSCOPE_API_KEY`
- `OPENAI_API_KEY`
- `GEMINI_API_KEY`
- `ANTHROPIC_API_KEY`
- `OPENAI_COMPATIBLE_API_KEY`

## 输出内容

项目的主要输出包括：

- 分镜结构化数据
- 每个镜头的图片 Prompt
- 每个镜头的运动 Prompt
- 生成后的图片 URL
- 生成后的单镜头视频 URL
- 合成后的视频文件

典型分镜 JSON 示例：

```json
{
  "shots": [
    {
      "index": 0,
      "scene": "一个赛博朋克风格的城市夜景",
      "image_prompt": "cyberpunk style, neon lights, dark atmosphere, futuristic...",
      "motion_prompt": "camera diving down smoothly from high altitude",
      "duration": 4,
      "camera_movement": "dive_down",
      "status": "pending"
    }
  ],
  "total_shots": 1,
  "total_duration": 4
}
```

## 适合用它做什么

- 验证 AI 视频工作流原型
- 演示从文本到分镜再到成片的流程
- 测试 Qwen Image 与 Wan 视频接口联动
- 作为后续视频生成产品或 Agent 的基础工程

## 当前限制

- 分镜解析规则目前以启发式规则为主，不是 LLM 驱动
- 图片和视频生成能力依赖外部 API，可用性受账号和配额影响
- 多镜头合成强依赖本机 `ffmpeg`
- 文档中的部分设计草案与当前代码实现未必完全同步

## 文档

- `web/README.md`: Web 界面说明
- `docs/QUICKSTART.md`: 快速开始文档
- `docs/PROJECT_STRUCTURE.md`: 项目结构说明
- `docs/WEB_ARCHITECTURE.md`: Web 架构说明
- `docs/QWEN_IMAGE_API.md`: Qwen Image 接口说明
- `docs/SUMMARY.md`: 项目总结
- `docs/design.md`: 设计草案与参考资料

## 一句话总结

从一句描述出发，完成分镜、出图、图生视频与成片合成的 AI 视频生成工作流。
