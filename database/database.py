import sqlite3
import os


BASE_DIR = os.path.dirname(
    os.path.dirname(
        os.path.abspath(__file__)
    )
)


DATABASE_PATH = os.path.join(
    BASE_DIR,
    "database",
    "dashboard.db"
)


def get_connection():

    os.makedirs(

        os.path.dirname(
            DATABASE_PATH
        ),

        exist_ok=True

    )


    return sqlite3.connect(
        DATABASE_PATH
    )