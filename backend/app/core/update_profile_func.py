async def update_user_profile(username: str, full_name: Optional[str], email: Optional[str]) -> bool:
    """Update user's profile information."""
    async with aiosqlite.connect(DB_PATH) as db:
        await db.execute(
            "UPDATE users SET full_name = ?, email = ? WHERE username = ?",
            (full_name, email, username)
        )
        await db.commit()
        return True
