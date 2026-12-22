from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.preference import UserPreference
from app.schemas.preference import UserPreferenceUpdate


class PreferenceService:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get_or_create(self, user_id: str) -> UserPreference:
        pref = self.db.scalar(
            select(UserPreference).where(UserPreference.user_id == user_id)
        )
        if not pref:
            pref = UserPreference(user_id=user_id)
            self.db.add(pref)
            self.db.commit()
            self.db.refresh(pref)
        return pref

    def update(self, user_id: str, payload: UserPreferenceUpdate) -> UserPreference:
        pref = self.get_or_create(user_id)
        data = payload.model_dump(exclude_unset=True)
        for field, value in data.items():
            if field == "currency_code" and isinstance(value, str):
                value = value.upper().strip()
            setattr(pref, field, value)
        self.db.commit()
        self.db.refresh(pref)
        return pref
