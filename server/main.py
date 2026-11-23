"""
可选的 Python 后端最小实现（FastAPI）。

前端默认使用 localStorage，不会调用这里。设置 VITE_RESUME_API 后，
src/services/repository.ts 的 HttpRepository 会打到下面这三个路由。

    pip install fastapi uvicorn
    uvicorn server.main:app --reload --port 8000

生产环境把 _write 换成数据库写入即可（简历数据本身就是 JSON 结构）。
"""

from __future__ import annotations

import json
import os
from pathlib import Path

from fastapi import FastAPI, Header, HTTPException

DATA_DIR = Path(os.getenv("RESUME_DATA_DIR", "./.resume-data"))
API_TOKEN = os.getenv("RESUME_API_TOKEN", "")

app = FastAPI(title="Resume Studio API", version="0.1.0")


def _user(token: str | None) -> str:
    if not API_TOKEN:
        return "anonymous"
    if not token or token != f"Bearer {API_TOKEN}":
        raise HTTPException(status_code=401, detail="invalid token")
    return "default"


def _path(uid: str) -> Path:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    return DATA_DIR / f"{uid}.json"


@app.get("/api/resume")
def read_resume(authorization: str | None = Header(default=None)):
    uid = _user(authorization)
    file = _path(uid)
    if not file.exists():
        raise HTTPException(status_code=404, detail="no draft")
    return json.loads(file.read_text(encoding="utf-8"))


@app.put("/api/resume")
def save_resume(payload: dict, authorization: str | None = Header(default=None)):
    uid = _user(authorization)
    # 结构校验交给前端的 normalizeResume，这里只做最基本的守门
    if "basic" not in payload or "meta" not in payload:
        raise HTTPException(status_code=422, detail="invalid resume payload")
    _path(uid).write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    return {"ok": True}


@app.delete("/api/resume")
def delete_resume(authorization: str | None = Header(default=None)):
    uid = _user(authorization)
    file = _path(uid)
    if file.exists():
        file.unlink()
    return {"ok": True}
