import asyncpg


async def create_postgres_pool(database_url: str) -> asyncpg.Pool:
    pool: asyncpg.Pool = await asyncpg.create_pool(
        dsn=database_url,
        min_size=1,
        max_size=10,
        command_timeout=10.0,
    )
    return pool
