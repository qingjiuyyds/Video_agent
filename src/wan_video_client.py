#!/usr/bin/env python3
"""
Wan 2.6 图生视频客户端
基于阿里云百炼 DashScope Video Synthesis API
"""

import os
import time
from typing import Any, Dict, Optional


class WanVideoClient:
    """Wan 2.6 图生视频客户端"""

    def __init__(self, api_key: Optional[str] = None, base_url: Optional[str] = None):
        self.api_key = api_key or os.getenv("DASHSCOPE_API_KEY")
        if not self.api_key:
            raise ValueError(
                "DASHSCOPE_API_KEY not found. "
                "Please set it via environment variable or pass it to constructor."
            )

        try:
            import requests
            self.requests = requests
        except ImportError:
            raise ImportError(
                "requests library not installed. "
                "Install it with: pip install requests"
            )

        self.base_url = (
            base_url
            or "https://dashscope.aliyuncs.com/api/v1/services/aigc/video-generation/video-synthesis"
        )
        self.task_url = "https://dashscope.aliyuncs.com/api/v1/tasks"
        self.max_retries = 2
        self.retry_backoff_seconds = 3

    def create_i2v_task(
        self,
        prompt: str,
        img_url: str,
        audio_url: Optional[str] = None,
        model: str = "wan2.6-i2v",
        resolution: str = "720P",
        duration: int = 5,
        prompt_extend: bool = True,
        audio: bool = False,
        shot_type: str = "multi"
    ) -> Dict[str, Any]:
        """创建图生视频任务"""
        payload = {
            "model": model,
            "input": {
                "prompt": prompt,
                "img_url": img_url
            },
            "parameters": {
                "resolution": resolution,
                "prompt_extend": prompt_extend,
                "duration": duration,
                "audio": audio,
                "shot_type": shot_type
            }
        }

        if audio_url:
            payload["input"]["audio_url"] = audio_url

        for attempt in range(self.max_retries + 1):
            response = None
            try:
                response = self.requests.post(
                    self.base_url,
                    headers={
                        "Authorization": f"Bearer {self.api_key}",
                        "Content-Type": "application/json",
                        "X-DashScope-Async": "enable"
                    },
                    json=payload,
                    timeout=120
                )
                response.raise_for_status()
                result = response.json()

                task_id = self._extract_task_id(result)
                if not task_id:
                    error_message = result.get("message", "No task_id returned")
                    if self._is_retryable_error(error_message) and attempt < self.max_retries:
                        self._sleep_before_retry(attempt)
                        continue
                    return {
                        "status": "failed",
                        "error": error_message,
                        "raw": result
                    }

                return {
                    "status": "success",
                    "task_id": task_id,
                    "raw": result
                }

            except self.requests.exceptions.HTTPError as e:
                error_message = self._extract_error_message(response, str(e))
                if self._is_retryable_error(error_message) and attempt < self.max_retries:
                    self._sleep_before_retry(attempt)
                    continue
                return {
                    "status": "failed",
                    "error": error_message
                }
            except self.requests.exceptions.RequestException as e:
                if attempt < self.max_retries:
                    self._sleep_before_retry(attempt)
                    continue
                return {
                    "status": "failed",
                    "error": f"Request error: {str(e)}"
                }
            except Exception as e:
                return {
                    "status": "failed",
                    "error": f"Unexpected error: {str(e)}"
                }

    def get_task(self, task_id: str) -> Dict[str, Any]:
        """查询任务状态"""
        try:
            response = self.requests.get(
                f"{self.task_url}/{task_id}",
                headers={
                    "Authorization": f"Bearer {self.api_key}"
                },
                timeout=60
            )
            response.raise_for_status()
            result = response.json()
            return {
                "status": "success",
                "data": result
            }

        except self.requests.exceptions.HTTPError as e:
            return {
                "status": "failed",
                "error": self._extract_error_message(response, str(e))
            }
        except self.requests.exceptions.RequestException as e:
            return {
                "status": "failed",
                "error": f"Request error: {str(e)}"
            }
        except Exception as e:
            return {
                "status": "failed",
                "error": f"Unexpected error: {str(e)}"
            }

    def wait_for_result(
        self,
        task_id: str,
        poll_interval: int = 5,
        timeout: int = 900
    ) -> Dict[str, Any]:
        """轮询直到任务完成"""
        start_time = time.time()

        while time.time() - start_time < timeout:
            task_result = self.get_task(task_id)
            if task_result["status"] != "success":
                return task_result

            data = task_result["data"]
            task_status = self._extract_task_status(data)

            if task_status == "SUCCEEDED":
                video_url = self._extract_video_url(data)
                if not video_url:
                    return {
                        "status": "failed",
                        "error": "Task succeeded but no video URL found",
                        "data": data
                    }

                return {
                    "status": "success",
                    "task_id": task_id,
                    "video_url": video_url,
                    "data": data
                }

            if task_status in {"FAILED", "CANCELED"}:
                return {
                    "status": "failed",
                    "error": self._extract_task_message(data) or f"Task {task_status}",
                    "data": data
                }

            time.sleep(poll_interval)

        return {
            "status": "failed",
            "error": "Timeout while waiting for video generation"
        }

    def _extract_task_id(self, result: Dict[str, Any]) -> Optional[str]:
        output = result.get("output", {})
        return output.get("task_id") or result.get("task_id")

    def _extract_task_status(self, result: Dict[str, Any]) -> str:
        output = result.get("output", {})
        return output.get("task_status") or result.get("task_status") or ""

    def _extract_task_message(self, result: Dict[str, Any]) -> str:
        output = result.get("output", {})
        return output.get("message") or result.get("message") or result.get("code", "")

    def _extract_video_url(self, result: Dict[str, Any]) -> Optional[str]:
        output = result.get("output", {})

        candidates = [
            output.get("video_url"),
            output.get("videoUrl"),
            output.get("url"),
            output.get("file_url")
        ]

        results = output.get("results") or output.get("video_results") or []
        if isinstance(results, list):
            for item in results:
                if not isinstance(item, dict):
                    continue
                candidates.extend([
                    item.get("video_url"),
                    item.get("videoUrl"),
                    item.get("url"),
                    item.get("file_url")
                ])

        for candidate in candidates:
            if candidate:
                return candidate

        return None

    def _extract_error_message(self, response: Any, fallback: str) -> str:
        try:
            data = response.json()
            return data.get("message") or data.get("error") or fallback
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
