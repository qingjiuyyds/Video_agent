#!/usr/bin/env python3
"""
VideoGenAgent Web API ??
?????????????? -> ?? -> ?? -> ??
"""

import os
import sys
import json
import uuid
import shutil
import subprocess
from flask import Flask, render_template, request, jsonify
from flask_cors import CORS
from threading import Thread
from datetime import datetime, timezone

# ? src ????????
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'src'))
from intent_parser import IntentParser
from prompt_optimizer import PromptOptimizer
from provider_protocol import export_provider_protocols, resolve_provider_request
from qwen_image_client import QwenImageClient
from wan_video_client import WanVideoClient

app = Flask(__name__)
CORS(app)  # ??????

# ????
API_KEY = os.getenv("DASHSCOPE_API_KEY")

# ????
OUTPUT_DIR = os.path.join(os.path.dirname(__file__), 'outputs')
os.makedirs(OUTPUT_DIR, exist_ok=True)
COMPOSE_DIR = os.path.join(OUTPUT_DIR, 'compose')
COMPOSE_TASK_DIR = os.path.join(COMPOSE_DIR, 'tasks')
COMPOSE_TMP_DIR = os.path.join(COMPOSE_DIR, 'tmp')
GENERATED_FINAL_DIR = os.path.join(os.path.dirname(__file__), 'static', 'generated', 'final')

for directory in (COMPOSE_DIR, COMPOSE_TASK_DIR, COMPOSE_TMP_DIR, GENERATED_FINAL_DIR):
    os.makedirs(directory, exist_ok=True)

compose_tasks = {}

TRANSITION_PRESETS = {
    "??": {"kind": "cut", "xfade": "fade", "duration": 0.05},
    "????": {"kind": "xfade", "xfade": "fade", "duration": 0.6},
    "????": {"kind": "xfade", "xfade": "dissolve", "duration": 0.7},
    "????": {"kind": "xfade", "xfade": "fadeblack", "duration": 0.55},
    "????": {"kind": "xfade", "xfade": "fadegrays", "duration": 0.65},
    "????": {"kind": "xfade", "xfade": "slideleft", "duration": 0.7},
    "????": {"kind": "xfade", "xfade": "slideright", "duration": 0.7},
    "????": {"kind": "xfade", "xfade": "slideup", "duration": 0.7},
    "????": {"kind": "xfade", "xfade": "slidedown", "duration": 0.7},
    "????": {"kind": "xfade", "xfade": "smoothleft", "duration": 0.7},
    "????": {"kind": "xfade", "xfade": "smoothright", "duration": 0.7},
    "????": {"kind": "xfade", "xfade": "smoothup", "duration": 0.7},
    "????": {"kind": "xfade", "xfade": "smoothdown", "duration": 0.7},
    "????": {"kind": "xfade", "xfade": "wipeleft", "duration": 0.7},
    "????": {"kind": "xfade", "xfade": "wiperight", "duration": 0.7},
    "????": {"kind": "xfade", "xfade": "wipeup", "duration": 0.7},
    "????": {"kind": "xfade", "xfade": "wipedown", "duration": 0.7},
    "????": {"kind": "xfade", "xfade": "fadewhite", "duration": 0.5},
    "????": {"kind": "xfade", "xfade": "circleopen", "duration": 0.8},
    "????": {"kind": "xfade", "xfade": "circleclose", "duration": 0.8},
    "????": {"kind": "xfade", "xfade": "rectcrop", "duration": 0.8},
    "????": {"kind": "xfade", "xfade": "circlecrop", "duration": 0.8},
    "????": {"kind": "xfade", "xfade": "radial", "duration": 0.8},
    "?????": {"kind": "xfade", "xfade": "pixelize", "duration": 0.65},
    "????": {"kind": "xfade", "xfade": "distance", "duration": 0.75},
    "????": {"kind": "end", "xfade": None, "duration": 0.0}
}


def now_iso():
    return datetime.now(timezone.utc).isoformat()


def resolve_generation_provider(data, capability):
    provider_request = resolve_provider_request(
        provider=data.get('provider'),
        capability=capability,
        api_key=data.get('api_key'),
        base_url=data.get('base_url')
    )

    if not provider_request["implemented"]:
        raise ValueError(
            f"{provider_request['label']} 当前只完成了统一调用协议，"
            f"本项目暂未实现 {capability} 能力的真实调用。"
        )

    if not provider_request["api_key"]:
        env_hint = " / ".join(provider_request["env_vars"]) or "对应平台环境变量"
        raise ValueError(
            f"未提供 {provider_request['label']} 的 API Key，请通过 api_key "
            f"或环境变量 {env_hint} 进行配置。"
        )

    return provider_request


def compose_task_file(task_id):
    return os.path.join(COMPOSE_TASK_DIR, f'{task_id}.json')


def save_compose_task(task):
    task["updated_at"] = now_iso()
    compose_tasks[task["id"]] = task
    with open(compose_task_file(task["id"]), 'w', encoding='utf-8') as fp:
        json.dump(task, fp, ensure_ascii=False, indent=2)


def load_compose_task(task_id):
    if task_id in compose_tasks:
        return compose_tasks[task_id]

    file_path = compose_task_file(task_id)
    if not os.path.exists(file_path):
        return None

    with open(file_path, 'r', encoding='utf-8') as fp:
        task = json.load(fp)

    compose_tasks[task_id] = task
    return task


def to_public_static_url(file_path):
    rel_path = os.path.relpath(file_path, os.path.join(os.path.dirname(__file__), 'static'))
    return f"/static/{rel_path.replace(os.sep, '/')}"


def download_video_source(source_url, destination_path):
    if not source_url:
        raise ValueError("??????")

    static_prefix = '/static/'
    if source_url.startswith(static_prefix):
        local_path = os.path.join(os.path.dirname(__file__), 'static', source_url[len(static_prefix):])
        if not os.path.exists(local_path):
            raise FileNotFoundError(f"?????????: {source_url}")
        shutil.copyfile(local_path, destination_path)
        return destination_path

    app_static_host = 'http://127.0.0.1:5000/static/'
    if source_url.startswith(app_static_host):
        relative_static_path = source_url[len(app_static_host):]
        local_path = os.path.join(os.path.dirname(__file__), 'static', relative_static_path)
        if not os.path.exists(local_path):
            raise FileNotFoundError(f"?????????: {source_url}")
        shutil.copyfile(local_path, destination_path)
        return destination_path

    try:
        import requests
    except ImportError as exc:
        raise ImportError("?? requests ????????????") from exc

    with requests.get(source_url, stream=True, timeout=180) as response:
        response.raise_for_status()
        with open(destination_path, 'wb') as fp:
            for chunk in response.iter_content(chunk_size=8192):
                if chunk:
                    fp.write(chunk)

    return destination_path


def run_ffmpeg(command):
    result = subprocess.run(
        command,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True
    )
    if result.returncode != 0:
        raise RuntimeError(result.stderr.strip() or "ffmpeg ????")


def normalize_video_clip(ffmpeg_path, input_path, output_path):
    run_ffmpeg([
        ffmpeg_path,
        '-y',
        '-i', input_path,
        '-vf', 'scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2,fps=25,format=yuv420p',
        '-c:v', 'libx264',
        '-preset', 'veryfast',
        '-crf', '23',
        '-movflags', '+faststart',
        '-an',
        output_path
    ])


def concat_video_clips(ffmpeg_path, clip_paths, output_path, task_tmp_dir):
    concat_file = os.path.join(task_tmp_dir, 'concat_inputs.txt')
    with open(concat_file, 'w', encoding='utf-8') as fp:
        for clip_path in clip_paths:
            fp.write(f"file '{clip_path}'\n")

    run_ffmpeg([
        ffmpeg_path,
        '-y',
        '-f', 'concat',
        '-safe', '0',
        '-i', concat_file,
        '-c', 'copy',
        output_path
    ])


def resolve_ffprobe_path(ffmpeg_path=None):
    candidates = []
    env_path = (os.getenv('FFPROBE_BINARY') or '').strip()
    if env_path:
        candidates.append(env_path)

    if ffmpeg_path:
        candidates.append(os.path.join(os.path.dirname(ffmpeg_path), 'ffprobe'))

    candidates.extend([
        shutil.which('ffprobe'),
        '/opt/homebrew/bin/ffprobe',
        '/opt/homebrew/Cellar/ffmpeg/8.0_1/bin/ffprobe',
        '/Applications/VideoFusion-macOS.app/Contents/Resources/ffprobe'
    ])

    for candidate in candidates:
        if candidate and os.path.isfile(candidate) and os.access(candidate, os.X_OK):
            return candidate

    return None


def get_video_duration_seconds(video_path, ffprobe_path=None, fallback_duration=4.0):
    probe_path = resolve_ffprobe_path(ffprobe_path)
    if not probe_path:
        return float(fallback_duration)

    try:
        result = subprocess.run(
            [
                probe_path,
                '-v', 'error',
                '-show_entries', 'format=duration',
                '-of', 'default=noprint_wrappers=1:nokey=1',
                video_path
            ],
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True
        )
        if result.returncode != 0:
            return float(fallback_duration)
        return float(result.stdout.strip())
    except Exception:
        return float(fallback_duration)


def compose_with_transitions(ffmpeg_path, clip_paths, shot_specs, output_path):
    durations = [
        get_video_duration_seconds(
            clip_path,
            ffprobe_path=ffmpeg_path,
            fallback_duration=shot_specs[index].get("duration", 4)
        )
        for index, clip_path in enumerate(clip_paths)
    ]

    command = [ffmpeg_path, '-y']
    for clip_path in clip_paths:
        command.extend(['-i', clip_path])

    filter_parts = []
    cumulative_duration = durations[0]
    current_label = '[0:v]'

    for index in range(1, len(clip_paths)):
        transition_label = shot_specs[index - 1].get("transition", "??")
        preset = TRANSITION_PRESETS.get(transition_label, TRANSITION_PRESETS["??"])
        transition_duration = preset["duration"]
        transition_name = preset["xfade"] or 'fade'
        output_label = f'[v{index}]'
        offset = max(cumulative_duration - transition_duration, 0)

        filter_parts.append(
            f"{current_label}[{index}:v]xfade=transition={transition_name}:duration={transition_duration}:offset={offset}{output_label}"
        )
        cumulative_duration = cumulative_duration + durations[index] - transition_duration
        current_label = output_label

    command.extend([
        '-filter_complex', ';'.join(filter_parts),
        '-map', current_label,
        '-c:v', 'libx264',
        '-preset', 'veryfast',
        '-crf', '23',
        '-pix_fmt', 'yuv420p',
        '-movflags', '+faststart',
        '-an',
        output_path
    ])
    run_ffmpeg(command)


def resolve_ffmpeg_path():
    candidates = []
    env_path = (os.getenv('FFMPEG_BINARY') or '').strip()
    if env_path:
        candidates.append(env_path)

    candidates.extend([
        shutil.which('ffmpeg'),
        '/opt/homebrew/bin/ffmpeg',
        '/opt/homebrew/Cellar/ffmpeg/8.0_1/bin/ffmpeg',
        '/Applications/VideoFusion-macOS.app/Contents/Resources/ffmpeg'
    ])

    for candidate in candidates:
        if candidate and os.path.isfile(candidate) and os.access(candidate, os.X_OK):
            return candidate

    return None


def process_compose_task(task_id):
    task = load_compose_task(task_id)
    if not task:
        return

    try:
        task["status"] = 'processing'
        task["progress"] = 5
        task["message"] = "??????????"
        task["started_at"] = now_iso()
        save_compose_task(task)

        shots = task["shots"]
        total_shots = len(shots)
        task_tmp_dir = os.path.join(COMPOSE_TMP_DIR, task_id)
        os.makedirs(task_tmp_dir, exist_ok=True)

        downloaded_paths = []
        for index, shot in enumerate(shots):
            shot["status"] = 'downloading'
            task["current_step"] = index + 1
            task["message"] = f"?????? {index + 1}/{total_shots}"
            task["progress"] = 10 + int((index / max(total_shots, 1)) * 35)
            save_compose_task(task)

            local_input_path = os.path.join(task_tmp_dir, f'shot_{index + 1}.mp4')
            download_video_source(shot["source_video_url"], local_input_path)
            shot["local_input_path"] = local_input_path
            shot["status"] = 'downloaded'
            downloaded_paths.append(local_input_path)
            task["completed_steps"] = index + 1
            save_compose_task(task)

        output_filename = f'{task_id}.mp4'
        output_path = os.path.join(GENERATED_FINAL_DIR, output_filename)

        if total_shots == 1:
            task["message"] = '单镜头成片正在落盘'
            task["progress"] = 85
            save_compose_task(task)
            shutil.copyfile(downloaded_paths[0], output_path)
        else:
            ffmpeg_path = resolve_ffmpeg_path()
            if not ffmpeg_path:
                raise RuntimeError('当前服务未安装 ffmpeg，暂时无法拼接多个分镜视频。')
            task["ffmpeg_path"] = ffmpeg_path
            save_compose_task(task)

            normalized_paths = []
            for index, shot in enumerate(shots):
                shot["status"] = 'normalizing'
                task["current_step"] = index + 1
                task["message"] = f'正在统一镜头 {index + 1}/{total_shots} 的视频格式'
                task["progress"] = 45 + int((index / max(total_shots, 1)) * 30)
                save_compose_task(task)

                normalized_path = os.path.join(task_tmp_dir, f'shot_{index + 1}_normalized.mp4')
                normalize_video_clip(ffmpeg_path, shot["local_input_path"], normalized_path)
                shot["normalized_path"] = normalized_path
                shot["status"] = 'completed'
                normalized_paths.append(normalized_path)
                save_compose_task(task)

            task["message"] = '正在拼接最终成片'
            task["progress"] = 85
            save_compose_task(task)
            has_effect_transition = any(
                TRANSITION_PRESETS.get(shot.get("transition", "纭垏"), TRANSITION_PRESETS["纭垏"])["kind"] == "xfade"
                for shot in shots[:-1]
            )
            if has_effect_transition:
                compose_with_transitions(ffmpeg_path, normalized_paths, shots, output_path)
            else:
                concat_video_clips(ffmpeg_path, normalized_paths, output_path, task_tmp_dir)

        completed_at = now_iso()
        final_video_url = to_public_static_url(output_path)
        task["status"] = 'completed'
        task["message"] = '最终成片已经生成完成'
        task["progress"] = 100
        task["completed_at"] = completed_at
        task["final_video_url"] = final_video_url
        task["share_url"] = final_video_url
        task["output_path"] = output_path
        task["output_filename"] = output_filename
        task["current_step"] = total_shots
        task["completed_steps"] = total_shots
        for shot in shots:
            shot["status"] = 'completed'
        save_compose_task(task)
    except Exception as exc:
        task["status"] = 'failed'
        task["message"] = "??????"
        task["error"] = str(exc)
        save_compose_task(task)


@app.route('/')
def index():
    """??"""
    return render_template('index.html')


@app.route('/api/config', methods=['GET'])
def get_config():
    """??????"""
    return jsonify({
        "api_key_configured": bool(API_KEY),
        "provider_protocols": export_provider_protocols(),
        "models": [
            {"value": "qwen-image-max", "label": "Qwen Image Max (????)"},
            {"value": "qwen-image-turbo", "label": "Qwen Image Turbo (??)"},
            {"value": "qwen-image-plus", "label": "Qwen Image Plus (??)"},
            {"value": "qwen-image-2.0", "label": "Qwen Image 2.0"},
            {"value": "z-image-turbo", "label": "Z-Image Turbo (??)"}
        ],
        "sizes": [
            {"value": "1664*928", "label": "1664?928 (16:9 ??)"},
            {"value": "1024*1024", "label": "1024?1024 (???)"},
            {"value": "720*1280", "label": "720?1280 (9:16 ??)"},
            {"value": "1280*720", "label": "1280?720 (16:9 ??)"}
        ]
    })


@app.route('/api/parse', methods=['POST'])
def parse_intent():
    """??????"""
    try:
        data = request.json
        user_input = data.get('prompt', '')
        
        if not user_input:
            return jsonify({"error": "???????"}), 400
        
        parser = IntentParser()
        result = parser.parse(user_input)
        
        return jsonify({
            "success": True,
            "data": result
        })
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route('/api/optimize', methods=['POST'])
def optimize_prompt():
    """浼樺寲 Prompt"""
    try:
        data = request.json
        shot = data.get('shot', {})
        style = data.get('style', 'realistic')
        model = data.get('model', 'dalle')
        original_prompt = data.get('original_prompt', '').strip()

        if original_prompt:
            shot = {
                **shot,
                "original_prompt": original_prompt
            }
        
        optimizer = PromptOptimizer()
        image_prompt = optimizer.optimize(shot, style, model)
        motion_prompt = optimizer.generate_motion_prompt(shot.get('camera_movement', 'static'))
        
        return jsonify({
            "success": True,
            "data": {
                "image_prompt": image_prompt,
                "motion_prompt": motion_prompt
            }
        })
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route('/api/image/generate', methods=['POST'])
def generate_image():
    """????????"""
    try:
        data = request.json or {}
        prompt = data.get('prompt', '').strip()
        model = data.get('model', 'qwen-image-max')
        size = data.get('size', '1664*928')
        shot_index = data.get('shot_index')

        if not prompt:
            return jsonify({"error": "缺少图片提示词"}), 400


        provider_request = resolve_generation_provider(data, "image")

        client = QwenImageClient(
            api_key=provider_request["api_key"],
            base_url=provider_request["base_url"]
        )
        result = client.generate(
            prompt=prompt,
            model=model,
            size=size
        )

        if result.get("status") != "success":
            return jsonify({
                "error": result.get("error", "图片生成失败")
            }), 500

        return jsonify({
            "success": True,
            "data": {
                "shot_index": shot_index,
                "image_url": result["image_url"],
                "provider": provider_request["provider"],
                "model": model,
                "size": size
            }
        })

    except ImportError as e:
        return jsonify({
            "error": f"图片生成依赖缺失: {str(e)}"
        }), 500
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route('/api/video/generate', methods=['POST'])
def generate_video():
    """????????"""
    try:
        data = request.json or {}
        prompt = data.get('prompt', '').strip()
        img_url = data.get('img_url', '').strip()
        audio_url = data.get('audio_url', '').strip() or None
        model = data.get('model', 'wan2.6-i2v')
        resolution = data.get('resolution', '720P')
        duration = int(data.get('duration', 5))
        prompt_extend = bool(data.get('prompt_extend', True))
        audio = bool(data.get('audio', False))
        shot_type = data.get('shot_type', 'multi')
        shot_index = data.get('shot_index')

        if not prompt:
            return jsonify({"error": "缺少视频提示词"}), 400

        if not img_url:
            return jsonify({"error": "缺少图生视频所需的图片 URL"}), 400


        provider_request = resolve_generation_provider(data, "video")

        client = WanVideoClient(
            api_key=provider_request["api_key"],
            base_url=provider_request["base_url"]
        )
        create_result = client.create_i2v_task(
            prompt=prompt,
            img_url=img_url,
            audio_url=audio_url,
            model=model,
            resolution=resolution,
            duration=duration,
            prompt_extend=prompt_extend,
            audio=audio,
            shot_type=shot_type
        )

        if create_result.get("status") != "success":
            return jsonify({
                "error": create_result.get("error", "创建视频任务失败")
            }), 500

        wait_result = client.wait_for_result(create_result["task_id"])
        if wait_result.get("status") != "success":
            return jsonify({
                "error": wait_result.get("error", "视频生成失败"),
                "task_id": create_result["task_id"]
            }), 500

        return jsonify({
            "success": True,
            "data": {
                "shot_index": shot_index,
                "task_id": wait_result["task_id"],
                "video_url": wait_result["video_url"],
                "provider": provider_request["provider"],
                "model": model,
                "resolution": resolution,
                "duration": duration
            }
        })

    except ImportError as e:
        return jsonify({
            "error": f"视频生成依赖缺失: {str(e)}"
        }), 500
    except ValueError as e:
        return jsonify({"error": str(e)}), 400
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route('/api/video/compose', methods=['POST'])
def compose_video():
    """创建最终成片合成任务"""
    try:
        data = request.json or {}
        shots = data.get('shots', [])

        if not isinstance(shots, list) or not shots:
            return jsonify({"error": "缺少可用于合成的分镜视频"}), 400

        normalized_shots = []
        for index, shot in enumerate(shots):
            source_video_url = (shot.get('video_url') or '').strip()
            if not source_video_url:
                return jsonify({"error": f"?? {index + 1} ??????"}), 400

            transition = shot.get('transition', '????' if index == len(shots) - 1 else '??')
            if transition not in TRANSITION_PRESETS:
                transition = '????' if index == len(shots) - 1 else '??'

            normalized_shots.append({
                "order": index + 1,
                "shot_index": shot.get('index', index),
                "scene": shot.get("scene", f"?? {index + 1}"),
                "duration": int(shot.get('duration', 5)),
                "source_video_url": source_video_url,
                "transition": transition,
                "status": 'pending'
            })

        task_id = f'compose_{uuid.uuid4().hex[:12]}'
        task = {
            "id": task_id,
            "status": 'pending',
            "progress": 0,
            "message": '等待开始',
            "error": None,
            "created_at": now_iso(),
            "updated_at": now_iso(),
            "started_at": None,
            "completed_at": None,
            "current_step": 0,
            "completed_steps": 0,
            "total_steps": len(normalized_shots),
            "shots": normalized_shots,
            "final_video_url": None,
            "share_url": None,
            "output_path": None,
            "output_filename": None
        }
        save_compose_task(task)

        thread = Thread(target=process_compose_task, args=(task_id,))
        thread.daemon = True
        thread.start()

        return jsonify({
            "success": True,
            "data": {
                "task_id": task_id,
                "status": task["status"],
                "progress": task["progress"]
            }
        })
    except ValueError as e:
        return jsonify({"error": str(e)}), 400
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route('/api/video/compose/<task_id>', methods=['GET'])
@app.route('/api/video/compose/<task_id>', methods=['GET'])
def get_compose_task(task_id):
    """获取最终成片合成任务状态"""
    task = load_compose_task(task_id)
    if not task:
        return jsonify({"error": "合成任务不存在"}), 404

    return jsonify({
        "success": True,
        "data": task
    })


if __name__ == '__main__':
    print("VideoGenAgent Web 服务启动")
    print("访问地址: http://localhost:5000")

    if not API_KEY:
        print("警告: 未设置 DASHSCOPE_API_KEY 环境变量")
        print("当前只能生成分镜脚本，无法调用真实图片和视频生成接口")
        print("设置方法: export DASHSCOPE_API_KEY='sk-...'")
        print()

    app.run(debug=True, host='0.0.0.0', port=5000, threaded=True)
