#!/usr/bin/env python3
"""
Qwen Image API 客户端
基于阿里云通义万相 API
"""

import os
import sys
import json
import time
from typing import Dict, Any, Optional


class QwenImageClient:
    """通义万相图片生成客户端"""
    
    def __init__(self, api_key: Optional[str] = None, base_url: Optional[str] = None):
        """
        初始化
        
        Args:
            api_key: DashScope API Key，如果不提供则从环境变量读取
        """
        self.api_key = api_key or os.getenv("DASHSCOPE_API_KEY")
        if not self.api_key:
            raise ValueError(
                "DASHSCOPE_API_KEY not found. "
                "Please set it via environment variable or pass it to constructor."
            )
        
        self.base_url = (
            base_url
            or "https://dashscope.aliyuncs.com/api/v1/services/aigc/multimodal-generation/generation"
        )
        
        # 延迟导入，避免未安装时报错
        try:
            import requests
            self.requests = requests
        except ImportError:
            raise ImportError(
                "requests library not installed. "
                "Install it with: pip install requests"
            )

        self.max_retries = 3
        self.retry_backoff_seconds = 2
    
    def generate(
        self,
        prompt: str,
        model: str = "qwen-image-max",
        size: str = "1664*928",
        negative_prompt: Optional[str] = None,
        prompt_extend: bool = True,
        watermark: bool = False
    ) -> Dict[str, Any]:
        """
        生成图片
        
        Args:
            prompt: 图片描述
            model: 模型名称
                - qwen-image-max (默认，最高质量)
                - qwen-image-turbo (快速)
                - qwen-image-plus-2026-01-09
                - qwen-image-max-2025-12-30
                - qwen-image-plus
                - qwen-image-2.0
                - z-image-turbo
            size: 图片尺寸
                - 1664*928 (默认，16:9 横屏)
                - 1024*1024 (正方形)
                - 720*1280 (9:16 竖屏)
                - 1280*720 (16:9 横屏小)
            negative_prompt: 负向提示词（避免的元素）
            prompt_extend: 是否自动增强提示词
            watermark: 是否添加水印
            
        Returns:
            {
                "status": "success" | "failed",
                "image_url": str,
                "error": str (失败时)
            }
        """
        # 默认负向提示词
        if negative_prompt is None:
            negative_prompt = (
                "低分辨率，低画质，肢体畸形，手指畸形，画面过饱和，"
                "蜡像感，人脸无细节，过度光滑，画面具有AI感。"
                "构图混乱。文字模糊，扭曲。"
            )
        
        # 构建请求
        payload = {
            "model": model,
            "input": {
                "messages": [
                    {
                        "role": "user",
                        "content": [
                            {
                                "text": prompt
                            }
                        ]
                    }
                ]
            },
            "parameters": {
                "negative_prompt": negative_prompt,
                "prompt_extend": prompt_extend,
                "watermark": watermark,
                "size": size
            }
        }
        
        for attempt in range(self.max_retries + 1):
            response = None
            try:
                response = self.requests.post(
                    self.base_url,
                    headers={
                        "Content-Type": "application/json",
                        "Authorization": f"Bearer {self.api_key}"
                    },
                    json=payload,
                    timeout=120
                )

                response.raise_for_status()
                result = response.json()

                if result.get("code"):
                    error_msg = result.get("message", "Unknown error")
                    if self._is_retryable_error(error_msg) and attempt < self.max_retries:
                        self._sleep_before_retry(attempt)
                        continue
                    return {
                        "status": "failed",
                        "error": error_msg
                    }

                output_data = result.get("output", {})
                choices = output_data.get("choices", [])

                if not choices:
                    return {
                        "status": "failed",
                        "error": "No choices in response"
                    }

                message = choices[0].get("message", {})
                content = message.get("content", [])

                if not content or not content[0].get("image"):
                    return {
                        "status": "failed",
                        "error": "No image URL in response"
                    }

                return {
                    "status": "success",
                    "image_url": content[0]["image"]
                }

            except self.requests.exceptions.HTTPError as e:
                error_detail = self._extract_error_detail(response, str(e))
                if self._is_retryable_error(error_detail) and attempt < self.max_retries:
                    self._sleep_before_retry(attempt)
                    continue
                return {
                    "status": "failed",
                    "error": error_detail
                }

            except self.requests.exceptions.RequestException as e:
                error_detail = f"Request error: {str(e)}"
                if attempt < self.max_retries:
                    self._sleep_before_retry(attempt)
                    continue
                return {
                    "status": "failed",
                    "error": error_detail
                }

            except Exception as e:
                return {
                    "status": "failed",
                    "error": f"Unexpected error: {str(e)}"
                }

    def _extract_error_detail(self, response, fallback: str) -> str:
        if response is None:
            return fallback

        try:
            return response.json().get("message", fallback)
        except Exception:
            return fallback

    def _is_retryable_error(self, error_text: str) -> bool:
        message = (error_text or "").lower()
        retry_markers = [
            "rate limit",
            "too many requests",
            "timeout",
            "temporarily unavailable",
            "service unavailable",
            "try again later"
        ]
        return any(marker in message for marker in retry_markers)

    def _sleep_before_retry(self, attempt: int) -> None:
        time.sleep(self.retry_backoff_seconds * (2 ** attempt))


# 使用示例
if __name__ == "__main__":
    import argparse
    
    parser = argparse.ArgumentParser(description="Qwen Image API 客户端测试")
    parser.add_argument("--prompt", "-p", required=True, help="图片描述")
    parser.add_argument("--model", "-m", default="qwen-image-max", help="模型名称")
    parser.add_argument("--size", "-s", default="1664*928", help="图片尺寸")
    parser.add_argument("--api-key", "-k", help="API Key")
    
    args = parser.parse_args()
    
    try:
        client = QwenImageClient(api_key=args.api_key)
        
        print(f"生成图片...")
        print(f"  模型: {args.model}")
        print(f"  尺寸: {args.size}")
        print(f"  提示词: {args.prompt}")
        print()
        
        result = client.generate(
            prompt=args.prompt,
            model=args.model,
            size=args.size
        )
        
        if result["status"] == "success":
            print(f"✓ 生成成功")
            print(f"  图片 URL: {result['image_url']}")
        else:
            print(f"✗ 生成失败: {result['error']}")
            sys.exit(1)
            
    except Exception as e:
        print(f"✗ 错误: {e}")
        sys.exit(1)
