from datetime import datetime, timezone
from typing import List, Optional, Tuple

from sqlalchemy import asc, desc, func, or_, select
from sqlalchemy.orm import Session

from app.core.exceptions import NotFoundError
from app.models.task import Task, TaskPriority, TaskStatus
from app.schemas.task import TaskCreate, TaskSummaryStats, TaskUpdate


class TaskService:
    def __init__(self, db: Session) -> None:
        self.db = db

    def list_tasks(
        self,
        user_id: str,
        *,
        status: Optional[TaskStatus] = None,
        priority: Optional[TaskPriority] = None,
        category: Optional[str] = None,
        search: Optional[str] = None,
        overdue_only: bool = False,
        limit: int = 50,
        offset: int = 0,
    ) -> Tuple[List[Task], int]:
        stmt = select(Task).where(Task.user_id == user_id)

        if status is not None:
            stmt = stmt.where(Task.status == status)
        if priority is not None:
            stmt = stmt.where(Task.priority == priority)
        if category:
            stmt = stmt.where(func.lower(Task.category) == category.strip().lower())
        if search:
            term = f"%{search.strip()}%"
            stmt = stmt.where(
                or_(
                    Task.title.ilike(term),
                    Task.description.ilike(term),
                    Task.category.ilike(term),
                )
            )
        if overdue_only:
            now = datetime.now(timezone.utc)
            stmt = stmt.where(
                Task.due_date.is_not(None),
                Task.due_date < now,
                Task.status.notin_([TaskStatus.COMPLETED, TaskStatus.ARCHIVED]),
            )

        count_stmt = select(func.count()).select_from(stmt.subquery())
        total = self.db.scalar(count_stmt) or 0

        items = list(
            self.db.scalars(
                stmt.order_by(
                    asc(Task.due_date.is_(None)),
                    asc(Task.due_date),
                    desc(Task.created_at),
                )
                .limit(limit)
                .offset(offset)
            ).all()
        )
        return items, total

    def get_task(self, user_id: str, task_id: str) -> Task:
        task = self.db.scalar(
            select(Task).where(Task.id == task_id, Task.user_id == user_id)
        )
        if not task:
            raise NotFoundError("Task", task_id)
        return task

    def create_task(self, user_id: str, payload: TaskCreate) -> Task:
        completed_at = (
            datetime.now(timezone.utc) if payload.status == TaskStatus.COMPLETED else None
        )
        task = Task(
            user_id=user_id,
            title=payload.title.strip(),
            description=payload.description.strip() if payload.description else None,
            category=payload.category.strip(),
            priority=payload.priority,
            status=payload.status,
            due_date=payload.due_date,
            reminder_at=payload.reminder_at,
            completed_at=completed_at,
            local_notification_id=payload.local_notification_id,
        )
        self.db.add(task)
        self.db.commit()
        self.db.refresh(task)
        return task

    def update_task(self, user_id: str, task_id: str, payload: TaskUpdate) -> Task:
        task = self.get_task(user_id, task_id)
        data = payload.model_dump(exclude_unset=True)

        for field, value in data.items():
            if field in {"title", "category"} and isinstance(value, str):
                value = value.strip()
            elif field == "description" and isinstance(value, str):
                value = value.strip()
            setattr(task, field, value)

        if "status" in data:
            if data["status"] == TaskStatus.COMPLETED:
                task.completed_at = datetime.now(timezone.utc)
            else:
                task.completed_at = None

        self.db.commit()
        self.db.refresh(task)
        return task

    def toggle_complete(self, user_id: str, task_id: str) -> Task:
        task = self.get_task(user_id, task_id)
        if task.status == TaskStatus.COMPLETED:
            task.status = TaskStatus.TODO
            task.completed_at = None
        else:
            task.status = TaskStatus.COMPLETED
            task.completed_at = datetime.now(timezone.utc)
        self.db.commit()
        self.db.refresh(task)
        return task

    def delete_task(self, user_id: str, task_id: str) -> None:
        task = self.get_task(user_id, task_id)
        self.db.delete(task)
        self.db.commit()

    def get_summary_stats(self, user_id: str) -> TaskSummaryStats:
        tasks = list(self.db.scalars(select(Task).where(Task.user_id == user_id)).all())
        now = datetime.now(timezone.utc)
        total = len(tasks)
        todo = sum(1 for t in tasks if t.status == TaskStatus.TODO)
        in_progress = sum(1 for t in tasks if t.status == TaskStatus.IN_PROGRESS)
        completed = sum(1 for t in tasks if t.status == TaskStatus.COMPLETED)
        overdue = 0
        for t in tasks:
            if (
                t.due_date is not None
                and t.status not in {TaskStatus.COMPLETED, TaskStatus.ARCHIVED}
            ):
                due = t.due_date
                if due.tzinfo is None:
                    due = due.replace(tzinfo=timezone.utc)
                if due < now:
                    overdue += 1
        urgent_open = sum(
            1
            for t in tasks
            if t.priority == TaskPriority.URGENT
            and t.status not in {TaskStatus.COMPLETED, TaskStatus.ARCHIVED}
        )
        completion_rate = round((completed / total) * 100.0, 1) if total > 0 else 0.0

        return TaskSummaryStats(
            total=total,
            todo=todo,
            in_progress=in_progress,
            completed=completed,
            overdue=overdue,
            urgent_open=urgent_open,
            completion_rate_pct=completion_rate,
        )
