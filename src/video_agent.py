#!/usr/bin/env python3
"""
VideoGenAgent 主控制器
协调整个视频生成流程
"""

import json
import time
from typing import Dict, List, Any, Optional
from dataclasses import dataclass, asdict

from intent_parser import IntentParser
from prompt_optimizer import PromptOptimizer

try:
    from qwen_image_client import QwenImageClient
    API_AVAILABLE = True
except ImportError:
    API_AVAILABLE = False
    print("警告: Qwen Image API 客户端不可用，只能生成分镜脚本")


@dataclass
class Shot:
    """分镜数据类"""
    index: int
    scene: str
    image_prompt: str
    image_url: str = ""
    motion_prompt: str = ""
    video_task_id: str = ""
    video_url: str = ""
    duration: int = 4
    camera_movement: str = ""
    status: str = "pending"


class VideoGenAgent:
    """视频生成 Agent 主控制器"""
    
    def __init__(self, config: Optional[Dict[str, Any]] = None):
        """
        初始化
        
        Args:
            config: 配置字典
                {
                    "api_key": "sk-...",  # DashScope API Key
                    "model": "qwen-image-max",  # 可选，默认 qwen-image-max
                    "size": "1664*928"  # 可选，默认 1664*928
                }
        """
        self.config = config or {}
        self.parser = IntentParser()
        self.optimizer = PromptOptimizer()
        self.storyboard: List[Shot] = []
        
        # 初始化 Qwen Image API 客户端（如果配置了）
        self.image_api = None
        if API_AVAILABLE:
            try:
                api_key = self.config.get("api_key") or os.getenv("DASHSCOPE_API_KEY")
                if api_key:
                    self.image_api = QwenImageClient(api_key=api_key)
                    print(f"✓ Qwen Image API 已初始化")
            except Exception as e:
                print(f"✗ Qwen Image API 初始化失败: {e}")
    
    def generate_video(self, user_input: str, model: str = "dalle") -> Dict[str, Any]:
        """
        生成视频的完整流程
        
        Args:
            user_input: 用户的视频描述
            model: 图片生成模型
            
        Returns:
            {
                "status": "success" | "failed",
                "output_path": str,
                "duration": int,
                "storyboard": List[Shot]
            }
        """
        print("=" * 80)
        print("VideoGenAgent 启动")
        print("=" * 80)
        
        # Step 1: 意图解析
        print("\nStep 1: 意图解析")
        intent = self.parser.parse(user_input)
        print(f"  风格: {intent['style']}")
        print(f"  情绪: {intent['mood']}")
        print(f"  分镜数: {len(intent['shots'])}")
        
        # Step 2: 创建分镜脚本
        print("\nStep 2: 创建分镜脚本")
        self._create_storyboard(intent, model)
        
        # Step 3: 生成图片（如果 API 可用）
        if self.image_api:
            print("\nStep 3: 生成图片")
            self._generate_images()
        else:
            print("\nStep 3: 跳过图片生成（API 未配置）")
        
        # Step 4-6: 视频生成和拼接（需要实现）
        # TODO: 实现视频生成和拼接
        
        return {
            "status": "success",
            "storyboard": [asdict(shot) for shot in self.storyboard],
            "total_shots": len(self.storyboard),
            "total_duration": sum(s.duration for s in self.storyboard)
        }
    
    def _create_storyboard(self, intent: Dict[str, Any], model: str):
        """创建分镜脚本"""
        style = intent["style"]
        shots_data = intent["shots"]
        
        self.storyboard = []
        
        for i, shot_data in enumerate(shots_data):
            prompt_input = {
                **shot_data,
                "original_prompt": intent.get("original_prompt", shot_data["scene"])
            }

            # 优化图片 prompt
            image_prompt = self.optimizer.optimize(prompt_input, style, model)
            
            # 生成运动 prompt
            motion_prompt = self.optimizer.generate_motion_prompt(
                shot_data["camera_movement"]
            )
            
            shot = Shot(
                index=i,
                scene=shot_data["scene"],
                image_prompt=image_prompt,
                motion_prompt=motion_prompt,
                duration=shot_data["duration"],
                camera_movement=shot_data["camera_movement"]
            )
            
            self.storyboard.append(shot)
            print(f"  镜头 {i+1}: {shot.scene[:40]}...")
        
        print(f"\n分镜脚本创建完成，共 {len(self.storyboard)} 个镜头")
    
    def _generate_images(self):
        """生成所有图片"""
        print(f"开始生成 {len(self.storyboard)} 张图片...")
        
        # 获取配置
        model = self.config.get("model", "qwen-image-max")
        size = self.config.get("size", "1664*928")
        
        for i, shot in enumerate(self.storyboard, 1):
            print(f"\n  [{i}/{len(self.storyboard)}] 生成镜头 {shot.index + 1}")
            print(f"    场景: {shot.scene[:40]}...")
            
            try:
                # 调用 Qwen Image API 生成图片
                result = self.image_api.generate(
                    prompt=shot.image_prompt,
                    model=model,
                    size=size
                )
                
                if result["status"] == "success":
                    shot.image_url = result["image_url"]
                    shot.status = "image_done"
                    print(f"    ✓ 成功: {shot.image_url[:60]}...")
                else:
                    shot.status = "failed"
                    print(f"    ✗ 失败: {result.get('error', 'Unknown error')}")
                
                # 避免 API 限流
                time.sleep(1)
                
            except Exception as e:
                shot.status = "failed"
                print(f"    ✗ 异常: {str(e)}")
        
        success_count = sum(1 for s in self.storyboard if s.status == "image_done")
        print(f"\n图片生成完成: {success_count}/{len(self.storyboard)}")
    
    def export_storyboard(self, filepath: str):
        """导出分镜脚本为 JSON"""
        data = {
            "shots": [asdict(shot) for shot in self.storyboard],
            "total_shots": len(self.storyboard),
            "total_duration": sum(s.duration for s in self.storyboard)
        }
        
        with open(filepath, 'w', encoding='utf-8') as f:
            json.dump(data, f, ensure_ascii=False, indent=2)
        
        print(f"\n分镜脚本已导出: {filepath}")


def main():
    """命令行入口"""
    import sys
    import os
    
    if len(sys.argv) < 2:
        print("Usage: python video_agent.py <video_description>")
        print("Example: python video_agent.py '一个赛博朋克风格的城市夜景'")
        print("\n环境变量:")
        print("  DASHSCOPE_API_KEY - 通义万相 API Key")
        print("\n获取 API Key:")
        print("  https://dashscope.console.aliyun.com/")
        sys.exit(1)
    
    user_input = " ".join(sys.argv[1:])
    
    # 从环境变量读取配置
    config = {}
    api_key = os.getenv("DASHSCOPE_API_KEY")
    if api_key:
        config["api_key"] = api_key
    
    agent = VideoGenAgent(config)
    result = agent.generate_video(user_input)
    
    # 导出分镜脚本
    agent.export_storyboard("storyboard.json")
    
    print("\n" + "=" * 80)
    print("完成")
    print("=" * 80)
    print(f"分镜数: {result['total_shots']}")
    print(f"总时长: {result['total_duration']} 秒")


if __name__ == "__main__":
    main()
