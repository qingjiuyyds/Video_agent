#!/usr/bin/env python3
"""
Prompt 优化器
针对不同的图片生成模型优化 prompt
"""

import json
import sys
from typing import Dict, Any


class PromptOptimizer:
    """Prompt 优化器"""
    
    def optimize(self, shot: Dict[str, Any], style: str, model: str = "dalle") -> str:
        """
        优化 prompt
        
        Args:
            shot: 分镜信息 {scene, camera_movement}
            style: 视觉风格
            model: 目标模型 (dalle/midjourney/stable-diffusion)
            
        Returns:
            优化后的 prompt
        """
        scene = shot["scene"]
        camera = shot.get("camera_movement", "static")
        source_prompt = shot.get("original_prompt", "").strip()
        
        # 风格前缀
        style_prefix = self._get_style_prefix(style)
        
        # 镜头运动描述
        camera_desc = self._get_camera_description(camera)
        model_name = (model or "").lower()
        prompt_subject = self._compose_prompt_subject(scene, source_prompt)
        
        # 根据模型组合 prompt
        if model_name.startswith("qwen-image") or model_name == "z-image-turbo":
            return (
                f"{style_prefix}, {prompt_subject}, {camera_desc}, cinematic composition, "
                f"rich atmosphere, fine details, professional lighting, film still quality"
            )
        elif model_name == "midjourney":
            return f"{style_prefix}, {prompt_subject}, {camera_desc}, 8k, highly detailed --ar 16:9 --v 6"
        elif model_name == "stable-diffusion":
            return f"{style_prefix}, {prompt_subject}, {camera_desc}, masterpiece, best quality"
        else:  # DALL-E
            return f"A cinematic {style_prefix} shot of {prompt_subject}, {camera_desc}, professional photography, 8k resolution"
    
    def _get_style_prefix(self, style: str) -> str:
        """获取风格前缀"""
        style_map = {
            "cyberpunk": "cyberpunk style, neon lights, dark atmosphere, futuristic",
            "anime": "anime style, vibrant colors, detailed illustration",
            "realistic": "photorealistic, cinematic lighting, high detail",
            "ink-painting": "traditional chinese ink painting, minimalist, artistic"
        }
        return style_map.get(style, "")
    
    def _get_camera_description(self, camera: str) -> str:
        """获取镜头运动描述"""
        camera_map = {
            "dive_down": "aerial view, camera diving down",
            "zoom_in": "camera slowly zooming in",
            "zoom_out": "camera pulling back",
            "rotate": "camera rotating around subject",
            "pan": "camera panning smoothly",
            "static": "static shot"
        }
        return camera_map.get(camera, "")

    def _compose_prompt_subject(self, scene: str, source_prompt: str) -> str:
        """组合镜头聚焦描述和原始完整提示词"""
        if not source_prompt:
            return scene

        normalized_scene = scene.strip()
        normalized_source = source_prompt.strip()

        if normalized_scene and normalized_scene != normalized_source and normalized_scene in normalized_source:
            return f"{normalized_source}, focus on {normalized_scene}"

        if normalized_scene and normalized_scene != normalized_source:
            return f"{normalized_source}, focus on {normalized_scene}"

        return normalized_source
    
    def generate_motion_prompt(self, camera: str) -> str:
        """生成视频运动 prompt"""
        motion_map = {
            "dive_down": "camera diving down smoothly from high altitude",
            "zoom_in": "camera slowly zooming in on the subject",
            "zoom_out": "camera pulling back to reveal wider scene",
            "rotate": "camera rotating 360 degrees around the subject",
            "pan": "camera panning horizontally across the scene",
            "static": "subtle ambient motion, slight camera shake"
        }
        return motion_map.get(camera, "camera static with natural motion")


def main():
    """命令行入口"""
    if len(sys.argv) < 2:
        print("Usage: python prompt_optimizer.py <json_input>")
        print("Example: echo '{\"shots\": [...], \"style\": \"cyberpunk\"}' | python prompt_optimizer.py")
        sys.exit(1)
    
    # 从标准输入读取 JSON
    data = json.load(sys.stdin)
    
    optimizer = PromptOptimizer()
    style = data.get("style", "realistic")
    model = data.get("model", "dalle")
    shots = data.get("shots", [])
    
    results = []
    for shot in shots:
        image_prompt = optimizer.optimize(shot, style, model)
        motion_prompt = optimizer.generate_motion_prompt(shot.get("camera_movement", "static"))
        
        results.append({
            "scene": shot["scene"],
            "image_prompt": image_prompt,
            "motion_prompt": motion_prompt
        })
    
    print(json.dumps(results, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
