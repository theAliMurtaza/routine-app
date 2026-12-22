from fastapi import APIRouter

from app.api.v1.endpoints import (
    analytics,
    budgets,
    health,
    notifications,
    preferences,
    search,
    tasks,
)
from app.modules.auth.router import router as auth_router
from app.modules.expenses.router import router as expenses_router

api_router = APIRouter()

api_router.include_router(health.router)
api_router.include_router(auth_router)
api_router.include_router(expenses_router)
api_router.include_router(tasks.router)
api_router.include_router(budgets.router)
api_router.include_router(preferences.router)
api_router.include_router(notifications.router)
api_router.include_router(analytics.router)
api_router.include_router(search.router)
