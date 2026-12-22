from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field

from app.models.task import TaskPriority, TaskStatus


class TaskCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=180)
    description: Optional[str] = Field(default=None, max_length=2000)
    category: str = Field(default="General", min_length=1, max_length=64)
    priority: TaskPriority = TaskPriority.MEDIUM
    status: TaskStatus = TaskStatus.TODO
    due_date: Optional[datetime] = None
    reminder_at: Optional[datetime] = None
    local_notification_id: Optional[str] = Field(default=None, max_length=128)


class TaskUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=180)
    description: Optional[str] = Field(default=None, max_length=2000)
    category: Optional[str] = Field(default=None, min_length=1, max_length=64)
    priority: Optional[TaskPriority] = None
    status: Optional[TaskStatus] = None
    due_date: Optional[datetime] = None
    reminder_at: Optional[datetime] = None
    local_notification_id: Optional[str] = Field(default=None, max_length=128)


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    user_id: str
    title: str
    description: Optional[str]
    category: str
    priority: TaskPriority
    status: TaskStatus
    due_date: Optional[datetime]
    reminder_at: Optional[datetime]
    completed_at: Optional[datetime]
    local_notification_id: Optional[str]
    created_at: datetime
    updated_at: datetime


class TaskSummaryStats(BaseModel):
    total: int
    todo: int
    in_progress: int
    completed: int
    overdue: int
    urgent_open: int
    completion_rate_pct: float
