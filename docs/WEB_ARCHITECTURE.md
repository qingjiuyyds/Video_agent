# VideoGenAgent Web æ¶æè¯´æ

è¿ä»½ææ¡£æè¿°å½å Web ç«¯çå®ç°ç»æãä¸»è¦æ¥å£ãProvider åè®®åè¿è¡æ¹å¼ã

## æ´ä½ç»æ

```text
æµè§å¨
  -> HTML / CSS / JavaScript åç«¯
  -> Flask Web æå¡
  -> Python ä¸å¡é»è¾
  -> Provider åè®®å±
  -> å¾ç / è§é¢çææ¥å£
  -> FFmpeg æç»åæ
```

## ä¸»è¦æ¨¡å

### åç«¯

ä¸»è¦æä»¶ï¼

- `web/templates/index.html`
- `web/static/css/style.css`
- `web/static/js/app.js`

èè´£ï¼

- æ¥æ¶ç¨æ·è¾å¥
- ç®¡çé¡µé¢ç¶æ
- è°ç¨åç«¯ API
- å±ç¤ºåéãå¾çãè§é¢ååæç»æ
- ç®¡ç provider éæ©ä¸ä¸´æ¶ Key è¾å¥

### åç«¯

ä¸»è¦æä»¶ï¼

- `web/app.py`

èè´£ï¼

- æä¾éç½®æ¥å£
- æä¾åéè§£ææ¥å£
- æä¾ Prompt ä¼åæ¥å£
- æä¾å¾ççææ¥å£
- æä¾åéå¤´è§é¢çææ¥å£
- æä¾æç»åææ¥å£
- è§£æ providerãapi_keyãbase_url ç­ç»ä¸è°ç¨å­æ®µ

### æ ¸å¿ä¸å¡é»è¾

ä¸»è¦æä»¶ï¼

- `src/intent_parser.py`
- `src/prompt_optimizer.py`
- `src/qwen_image_client.py`
- `src/wan_video_client.py`
- `src/provider_protocol.py`
- `src/video_agent.py`

## Provider åè®®

é¡¹ç®å½åç»ä¸ä½¿ç¨ä»¥ä¸å­æ®µæè¿°å¤é¨æ¨¡åè°ç¨ï¼

- `provider`
- `api_key`
- `base_url`
- `model`

å½åæ¯æç provider æ è¯ï¼

- `dashscope`
- `openai`
- `gemini`
- `anthropic`
- `openai-compatible`

çå®å®ç°ç¶æï¼

- `dashscope` å·²å®ç°å¾ççæä¸å¾çè§é¢
- å¶ä» provider å½åæ¯åè®®é¢çç¶æï¼åç«¯ä¼æç¡®è¿åâå°æªå®ç°çå®è°ç¨âçæç¤º

## Web ç«¯å·¥ä½æµ

### 1. åéè§£æ

åç«¯å°ç¨æ·è¾å¥æäº¤å°ï¼

- `POST /api/parse`

åç«¯è°ç¨ `IntentParser`ï¼è¿åç»æååéç»æã

### 2. Prompt ä¼å

åç«¯å¯å°åä¸ªéå¤´æäº¤å°ï¼

- `POST /api/optimize`

åç«¯è°ç¨ `PromptOptimizer`ï¼è¿åå¾ç Prompt åè¿å¨ Promptã

### 3. å¾ççæ

åç«¯æäº¤å°ï¼

- `POST /api/image/generate`

åç«¯åè§£æ provider è¯·æ±ï¼åè°ç¨å½åå·²å®ç°çå¾çå®¢æ·ç«¯ã

### 4. è§é¢çæ

åç«¯æäº¤å°ï¼

- `POST /api/video/generate`

åç«¯åè§£æ provider è¯·æ±ï¼åè°ç¨å½åå·²å®ç°çè§é¢å®¢æ·ç«¯ã

### 5. æçåæ

åç«¯æäº¤å°ï¼

- `POST /api/video/compose`

åç«¯å¨åå°å¤çåæä»»å¡ï¼å¹¶å¯éè¿ï¼

- `GET /api/video/compose/<task_id>`

è½®è¯¢æ¥çç¶æã

## æ¥å£æ¦è§

### `GET /api/config`

è¿åæå¡ç«¯éç½®æè¦ï¼ä¾å¦ï¼

- æ¯å¦å·²ç»éç½®æå¡ç«¯ Key
- å½å provider åè®®æè¦
- å¯éå¾çæ¨¡å
- å¯éå¾çå°ºå¯¸

### `POST /api/parse`

è¯·æ±ç¤ºä¾ï¼

```json
{
  "prompt": "ä¸æ®µè§é¢æè¿°ææ¬"
}
```

### `POST /api/optimize`

è¯·æ±ç¤ºä¾ï¼

```json
{
  "shot": {
    "scene": "åå¸å¤æ¯",
    "camera_movement": "dive_down"
  },
  "style": "cyberpunk",
  "model": "qwen-image-max"
}
```

### `POST /api/image/generate`

è¯·æ±ç¤ºä¾ï¼

```json
{
  "provider": "dashscope",
  "shot_index": 0,
  "prompt": "cyberpunk city at night...",
  "model": "qwen-image-max",
  "size": "1664*928",
  "api_key": "sk-ä¸´æ¶è°è¯Key",
  "base_url": "https://dashscope.aliyuncs.com/api/v1"
}
```

### `POST /api/video/generate`

è¯·æ±ç¤ºä¾ï¼

```json
{
  "provider": "dashscope",
  "shot_index": 0,
  "prompt": "camera diving down through a rainy cyberpunk street",
  "img_url": "https://example.com/image.png",
  "model": "wan2.6-i2v",
  "duration": 5,
  "api_key": "sk-ä¸´æ¶è°è¯Key",
  "base_url": "https://dashscope.aliyuncs.com/api/v1"
}
```

### `POST /api/video/compose`

è¯·æ±ä½åå«éå¤´è§é¢å°åä¸è½¬åºè®¾ç½®ï¼ç¨äºçææç»æçã

## Key ä¸å®å¨è¯´æ

æ¨èéè¿ç¯å¢åééç½®çå®è½åï¼å¸¸è§å½ååæ¬ï¼

- `DASHSCOPE_API_KEY`
- `OPENAI_API_KEY`
- `GEMINI_API_KEY`
- `ANTHROPIC_API_KEY`
- `OPENAI_COMPATIBLE_API_KEY`

æ¨èåæ³ï¼

- ä¼åå¨æå¡ç«¯ç¯å¢åéä¸­éç½® Key
- ä¸æçå® Key åå¥ä»£ç æææ¡£
- ä¸æçå® Key æäº¤å°ä»åº

å½åè¡ä¸ºè¯´æï¼

- åç«¯æ¯æä¸´æ¶è¾å¥ Key è¿è¡è°è¯
- åç«¯ä¸ä¼æè¾å¥ç Key æä¹åä¿å­å°æµè§å¨æ¬å°å­å¨
- åç«¯ä¼åä½¿ç¨è¯·æ±åä¼ å¥ç `api_key`ï¼å¦åéåå° provider å¯¹åºç¯å¢åé

## æ¬å°è¿è¡

### å®è£ä¾èµ

```bash
cd web
pip install -r requirements.txt
```

### éç½®ç¯å¢åé

#### macOS / Linux

```bash
export DASHSCOPE_API_KEY="sk-ä½ çKey"
```

#### Windows PowerShell

```powershell
$env:DASHSCOPE_API_KEY="sk-ä½ çKey"
```

### å¯å¨æå¡

```bash
python app.py
```

æå¼ï¼`http://localhost:5000`

## åæä¾èµ

å¦æéè¦æç»è§é¢åæï¼è¯·ä¿è¯ç³»ç»ä¸­å¯ç¨ï¼

- `ffmpeg`
- å¯éï¼`ffprobe`

## ä¸å¥è¯æ»ç»

Web ç«¯æææ¬åéãåºå¾ãå¾çè§é¢åæç»åæä¸²æäºä¸æ¡å¯è§åçè§é¢çææµæ°´çº¿ã
