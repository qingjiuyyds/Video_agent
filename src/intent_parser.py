#!/usr/bin/env python3
"""
意图解析器
解析用户输入，提取风格、情绪、分镜信息
"""

import json
import re
import sys
from typing import Dict, List, Any


class IntentParser:
    """意图解析器"""
    
    def parse(self, user_input: str) -> Dict[str, Any]:
        """
        解析用户意图
        
        Args:
            user_input: 用户的视频描述
            
        Returns:
            {
                "style": str,      # 视觉风格
                "mood": str,       # 情绪基调
                "shots": [         # 分镜列表
                    {
                        "scene": str,
                        "duration": int,
                        "camera_movement": str
                    }
                ]
            }
        """
        # 检测风格
        style = self._detect_style(user_input)
        
        # 检测情绪
        mood = self._detect_mood(user_input)
        
        # 提取分镜
        shots = self._extract_shots(user_input)
        
        return {
            "style": style,
            "mood": mood,
            "original_prompt": user_input,
            "shots": shots
        }
    
    def _detect_style(self, text: str) -> str:
        """检测视觉风格"""
        if "赛博朋克" in text or "cyberpunk" in text.lower():
            return "cyberpunk"
        elif "动漫" in text or "anime" in text.lower():
            return "anime"
        elif "水墨" in text:
            return "ink-painting"
        else:
            return "realistic"
    
    def _detect_mood(self, text: str) -> str:
        """检测情绪基调"""
        if "紧张" in text or "惊悚" in text:
            return "tense"
        elif "欢快" in text or "快乐" in text:
            return "joyful"
        elif "忧郁" in text or "悲伤" in text:
            return "melancholic"
        else:
            return "neutral"
    
    def _extract_shots(self, text: str) -> List[Dict[str, Any]]:
        """提取分镜"""
        segments = self._split_by_shot_headers(text)

        if len(segments) <= 1:
            segments = self._split_by_transition_markers(text)

        # 如果没有明确镜头切换词，再按句号/换行切分，但不按逗号切。
        if len(segments) <= 1:
            sentence_separators = ["。", "\n", "\r\n"]
            segments = self._split_by_separators(text, sentence_separators)

        # 没有明显切分时，整段作为一个镜头。
        if not segments:
            segments = [text.strip()]

        # 限制最多8个镜头
        segments = segments[:8]
        
        shots = []
        for i, seg in enumerate(segments):
            camera = self._detect_camera_movement(seg)
            duration = 4 if i < len(segments) - 1 else 5
            
            shots.append({
                "scene": seg,
                "duration": duration,
                "camera_movement": camera
            })
        
        return shots

    def _split_by_shot_headers(self, text: str) -> List[str]:
        """优先识别“镜头一：”“镜头4:”这类标题式分镜"""
        pattern = re.compile(r'(^|\n)\s*(镜头\s*[一二三四五六七八九十百零两0-9]+\s*[:：])', re.MULTILINE)
        matches = list(pattern.finditer(text))

        if not matches:
            return []

        segments = []
        for index, match in enumerate(matches):
            start = match.start(2)
            end = matches[index + 1].start(2) if index + 1 < len(matches) else len(text)
            segment = text[start:end].strip()
            if segment:
                segments.append(segment)

        return segments

    def _split_by_transition_markers(self, text: str) -> List[str]:
        """
        按句首/换行处的转场提示拆分，避免把“最后几颗扣子”这类正文内容误切开
        """
        pattern = re.compile(
            r'(?:^|[。！？\n\r]+)\s*(?:然后|接着|随后|最后|镜头切换到|切换到|转场到)\s*',
            re.MULTILINE
        )

        parts = []
        last_index = 0
        for match in pattern.finditer(text):
            segment = text[last_index:match.start()].strip(" ，。；;\n\r\t")
            if segment:
                parts.append(segment)
            last_index = match.end()

        tail = text[last_index:].strip(" ，。；;\n\r\t")
        if tail:
            parts.append(tail)

        return parts

    def _split_by_separators(self, text: str, separators: List[str]) -> List[str]:
        """按指定分隔词拆分，并过滤空片段"""
        segments = [text]
        for sep in separators:
            new_segments = []
            for seg in segments:
                new_segments.extend(seg.split(sep))
            segments = new_segments

        return [s.strip(" ，。；;\n\r\t") for s in segments if s.strip(" ，。；;\n\r\t")]
    
    def _detect_camera_movement(self, text: str) -> str:
        """检测镜头运动"""
        if "俯冲" in text or "下降" in text:
            return "dive_down"
        elif "推进" in text or "靠近" in text or "聚焦" in text:
            return "zoom_in"
        elif "拉远" in text or "后退" in text:
            return "zoom_out"
        elif "旋转" in text or "环绕" in text:
            return "rotate"
        elif "平移" in text or "移动" in text:
            return "pan"
        else:
            return "static"


def main():
    """命令行入口"""
    if len(sys.argv) > 1:
        user_input = " ".join(sys.argv[1:])
    else:
        user_input = sys.stdin.read().strip()
    
    parser = IntentParser()
    result = parser.parse(user_input)
    
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
