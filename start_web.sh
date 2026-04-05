#!/bin/bash

# VideoGenAgent Web 启动脚本

echo "╔══════════════════════════════════════════════════════════════════════════════╗"
echo "║                                                                              ║"
echo "║                    VideoGenAgent Web 服务启动脚本                             ║"
echo "║                                                                              ║"
echo "╚══════════════════════════════════════════════════════════════════════════════╝"
echo ""

# 检查 Python
if ! command -v python3 &> /dev/null; then
    echo "❌ 错误: 未找到 Python 3"
    echo "   请先安装 Python 3: https://www.python.org/downloads/"
    exit 1
fi

echo "✅ Python 版本: $(python3 --version)"
echo ""

# 检查依赖
echo "📦 检查依赖..."
if ! python3 -c "import flask" 2>/dev/null; then
    echo "⚠️  未安装 Flask，正在安装依赖..."
    pip3 install -r web/requirements.txt
    if [ $? -ne 0 ]; then
        echo "❌ 依赖安装失败"
        exit 1
    fi
    echo "✅ 依赖安装完成"
else
    echo "✅ 依赖已安装"
fi
echo ""

# 检查 API Key
if [ -z "$DASHSCOPE_API_KEY" ]; then
    echo "⚠️  警告: 未设置 DASHSCOPE_API_KEY 环境变量"
    echo "   只能生成分镜脚本，无法调用图片生成 API"
    echo ""
    echo "   设置方法:"
    echo "   export DASHSCOPE_API_KEY='sk-...'"
    echo ""
else
    echo "✅ API Key 已配置"
    echo ""
fi

# 启动服务
echo "🚀 启动 Web 服务..."
echo ""
python3 web/app.py
