#!/usr/bin/env python3
"""
Unified provider protocol metadata and request resolution helpers.
"""

import os
from typing import Any, Dict, List, Optional


PROVIDER_SPECS: Dict[str, Dict[str, Any]] = {
    "dashscope": {
        "id": "dashscope",
        "label": "DashScope",
        "aliases": ["aliyun", "qwen"],
        "env_vars": ["DASHSCOPE_API_KEY"],
        "status": "ready",
        "implemented_capabilities": {
            "image": True,
            "video": True,
            "llm": False,
        },
        "default_base_urls": {
            "image": "https://dashscope.aliyuncs.com/api/v1/services/aigc/multimodal-generation/generation",
            "video": "https://dashscope.aliyuncs.com/api/v1/services/aigc/video-generation/video-synthesis",
        },
    },
    "openai": {
        "id": "openai",
        "label": "OpenAI",
        "aliases": [],
        "env_vars": ["OPENAI_API_KEY"],
        "status": "planned",
        "implemented_capabilities": {
            "image": False,
            "video": False,
            "llm": False,
        },
        "default_base_urls": {
            "llm": "https://api.openai.com/v1",
            "image": "https://api.openai.com/v1",
        },
    },
    "gemini": {
        "id": "gemini",
        "label": "Gemini",
        "aliases": ["google"],
        "env_vars": ["GEMINI_API_KEY", "GOOGLE_API_KEY"],
        "status": "planned",
        "implemented_capabilities": {
            "image": False,
            "video": False,
            "llm": False,
        },
        "default_base_urls": {
            "llm": "https://generativelanguage.googleapis.com",
        },
    },
    "anthropic": {
        "id": "anthropic",
        "label": "Claude",
        "aliases": ["claude"],
        "env_vars": ["ANTHROPIC_API_KEY"],
        "status": "planned",
        "implemented_capabilities": {
            "image": False,
            "video": False,
            "llm": False,
        },
        "default_base_urls": {
            "llm": "https://api.anthropic.com",
        },
    },
    "openai-compatible": {
        "id": "openai-compatible",
        "label": "OpenAI Compatible",
        "aliases": ["custom-openai", "compatible"],
        "env_vars": ["OPENAI_COMPATIBLE_API_KEY"],
        "status": "planned",
        "implemented_capabilities": {
            "image": False,
            "video": False,
            "llm": False,
        },
        "default_base_urls": {
            "llm": "",
            "image": "",
            "video": "",
        },
    },
}

DEFAULT_PROVIDER_BY_CAPABILITY = {
    "image": "dashscope",
    "video": "dashscope",
    "llm": "dashscope",
}


def normalize_provider(provider: Optional[str], capability: str = "llm") -> str:
    candidate = (provider or DEFAULT_PROVIDER_BY_CAPABILITY.get(capability, "dashscope")).strip().lower()
    if candidate in PROVIDER_SPECS:
        return candidate

    for provider_id, spec in PROVIDER_SPECS.items():
        if candidate in spec.get("aliases", []):
            return provider_id

    return DEFAULT_PROVIDER_BY_CAPABILITY.get(capability, "dashscope")


def get_provider_spec(provider: Optional[str], capability: str = "llm") -> Dict[str, Any]:
    provider_id = normalize_provider(provider, capability)
    return PROVIDER_SPECS[provider_id]


def resolve_provider_api_key(spec: Dict[str, Any], explicit_api_key: Optional[str] = None) -> str:
    if explicit_api_key and explicit_api_key.strip():
        return explicit_api_key.strip()

    for env_var in spec.get("env_vars", []):
        value = os.getenv(env_var, "").strip()
        if value:
            return value

    return ""


def resolve_provider_request(
    provider: Optional[str],
    capability: str,
    api_key: Optional[str] = None,
    base_url: Optional[str] = None
) -> Dict[str, Any]:
    spec = get_provider_spec(provider, capability)
    resolved_key = resolve_provider_api_key(spec, api_key)
    resolved_base_url = (base_url or spec.get("default_base_urls", {}).get(capability, "")).strip()

    return {
        "provider": spec["id"],
        "label": spec["label"],
        "status": spec["status"],
        "capability": capability,
        "implemented": bool(spec.get("implemented_capabilities", {}).get(capability, False)),
        "api_key": resolved_key,
        "env_vars": spec.get("env_vars", []),
        "base_url": resolved_base_url,
    }


def export_provider_protocols() -> List[Dict[str, Any]]:
    protocols: List[Dict[str, Any]] = []
    for spec in PROVIDER_SPECS.values():
        protocols.append({
            "id": spec["id"],
            "label": spec["label"],
            "status": spec["status"],
            "env_vars": spec.get("env_vars", []),
            "configured": any(bool(os.getenv(env_var, "").strip()) for env_var in spec.get("env_vars", [])),
            "implemented_capabilities": spec.get("implemented_capabilities", {}),
            "default_base_urls": spec.get("default_base_urls", {}),
        })
    return protocols
