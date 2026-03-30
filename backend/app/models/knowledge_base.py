from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class KnowledgeBaseCreate(BaseModel):
    type: str      # "prompt", "text", "url", "file"
    title: str
    content: str
    url: Optional[str] = None
    file_path: Optional[str] = None
    active: bool = True


class KnowledgeBaseUpdate(BaseModel):
    type: Optional[str] = None
    title: Optional[str] = None
    content: Optional[str] = None
    url: Optional[str] = None
    file_path: Optional[str] = None
    active: Optional[bool] = None


class KnowledgeBaseResponse(BaseModel):
    id: str
    type: str
    title: str
    content: str
    url: Optional[str] = None
    file_path: Optional[str] = None
    active: bool
    created_at: datetime
