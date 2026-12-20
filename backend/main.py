
from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, Field
from pathlib import Path
from datetime import datetime
from typing import Optional
import sqlite3
import requests
import json
import hashlib
import secrets
import hmac
import base64
import time
import os


# ==========================================
# НАСТРОЙКИ
# ==========================================

app = FastAPI(title="АвтоПомощник API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

OLLAMA_URL = "http://localhost:11434/api/chat"
MODEL = "qwen3:4b"

MAX_QUESTIONS = 4
TOKEN_LIFETIME = 60 * 60 * 24 * 30

DB_PATH = Path(__file__).with_name("autohelper.db")

security = HTTPBearer(auto_error=False)

SECRET_KEY = None


# ==========================================
# БАЗА ДАННЫХ
# ==========================================

def get_db():

    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")

    return connection


def init_db():

    global SECRET_KEY

    with get_db() as connection:

        # Пользователи

        connection.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                password_hash TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
        """)

        # Диагностики

        connection.execute("""
            CREATE TABLE IF NOT EXISTS diagnoses (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER REFERENCES users(id),
                created_at TEXT NOT NULL,
                brand TEXT,
                model TEXT,
                year TEXT,
                description TEXT,
                symptoms TEXT,
                history TEXT,
                result TEXT
            )
        """)

        # Миграция старой таблицы diagnoses

        columns = [
            row["name"]
            for row in connection.execute(
                "PRAGMA table_info(diagnoses)"
            ).fetchall()
        ]

        if "user_id" not in columns:

            connection.execute("""
                ALTER TABLE diagnoses
                ADD COLUMN user_id INTEGER REFERENCES users(id)
            """)

        # Профили.
        # Пересоздаём старую таблицу, в которой был разрешён
        # только один профиль с id = 1.

        profile_table = connection.execute("""
            SELECT sql
            FROM sqlite_master
            WHERE type = 'table' AND name = 'profiles'
        """).fetchone()

        if profile_table:

            old_sql = profile_table["sql"] or ""

            if "CHECK (id = 1)" in old_sql or "CHECK(id=1)" in old_sql:

                connection.execute("""
                    ALTER TABLE profiles
                    RENAME TO profiles_legacy
                """)

                connection.execute("""
                    CREATE TABLE profiles (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        user_id INTEGER UNIQUE REFERENCES users(id),
                        name TEXT DEFAULT '',
                        email TEXT DEFAULT '',
                        primary_brand TEXT DEFAULT '',
                        primary_model TEXT DEFAULT '',
                        primary_year TEXT DEFAULT ''
                    )
                """)

                old_profile = connection.execute("""
                    SELECT *
                    FROM profiles_legacy
                    WHERE id = 1
                """).fetchone()

                if old_profile:

                    connection.execute("""
                        INSERT INTO profiles (
                            id,
                            name,
                            email,
                            primary_brand,
                            primary_model,
                            primary_year
                        )
                        VALUES (?, ?, ?, ?, ?, ?)
                    """, (
                        old_profile["id"],
                        old_profile["name"] or "",
                        old_profile["email"] or "",
                        old_profile["primary_brand"] or "",
                        old_profile["primary_model"] or "",
                        old_profile["primary_year"] or ""
                    ))

                connection.execute("DROP TABLE profiles_legacy")

        else:

            connection.execute("""
                CREATE TABLE profiles (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id INTEGER UNIQUE REFERENCES users(id),
                    name TEXT DEFAULT '',
                    email TEXT DEFAULT '',
                    primary_brand TEXT DEFAULT '',
                    primary_model TEXT DEFAULT '',
                    primary_year TEXT DEFAULT ''
                )
            """)

        # Индексы

        connection.execute("""
            CREATE INDEX IF NOT EXISTS idx_diagnoses_user
            ON diagnoses(user_id)
        """)

        # Секретный ключ для токенов

        connection.execute("""
            CREATE TABLE IF NOT EXISTS app_settings (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL
            )
        """)

        connection.execute("""
            INSERT OR IGNORE INTO app_settings (key, value)
            VALUES ('secret_key', ?)
        """, (secrets.token_hex(32),))

        SECRET_KEY = connection.execute("""
            SELECT value
            FROM app_settings
            WHERE key = 'secret_key'
        """).fetchone()["value"]


init_db()


# ==========================================
# ПАРОЛИ
# ==========================================

def hash_password(password):

    salt = secrets.token_bytes(16)

    password_hash = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt,
        310000
    )

    return (
        salt.hex()
        + "$"
        + password_hash.hex()
    )


def verify_password(password, stored_hash):

    try:

        salt_hex, hash_hex = stored_hash.split("$")

        salt = bytes.fromhex(salt_hex)

        expected_hash = bytes.fromhex(hash_hex)

        actual_hash = hashlib.pbkdf2_hmac(
            "sha256",
            password.encode("utf-8"),
            salt,
            310000
        )

        return hmac.compare_digest(
            actual_hash,
            expected_hash
        )

    except (ValueError, TypeError):

        return False


# ==========================================
# ТОКЕНЫ АВТОРИЗАЦИИ
# ==========================================

def encode_token(user_id):

    expires_at = int(time.time()) + TOKEN_LIFETIME

    payload = f"{user_id}:{expires_at}"

    payload_bytes = payload.encode("utf-8")

    encoded_payload = base64.urlsafe_b64encode(
        payload_bytes
    ).decode("utf-8").rstrip("=")

    signature = hmac.new(
        SECRET_KEY.encode("utf-8"),
        encoded_payload.encode("utf-8"),
        hashlib.sha256
    ).digest()

    encoded_signature = base64.urlsafe_b64encode(
        signature
    ).decode("utf-8").rstrip("=")

    return f"{encoded_payload}.{encoded_signature}"


def decode_token(token):

    try:

        encoded_payload, encoded_signature = token.split(".")

        expected_signature = hmac.new(
            SECRET_KEY.encode("utf-8"),
            encoded_payload.encode("utf-8"),
            hashlib.sha256
        ).digest()

        padding = "=" * (-len(encoded_signature) % 4)

        actual_signature = base64.urlsafe_b64decode(
            encoded_signature + padding
        )

        if not hmac.compare_digest(
            expected_signature,
            actual_signature
        ):
            raise ValueError("Неверная подпись")

        padding = "=" * (-len(encoded_payload) % 4)

        payload = base64.urlsafe_b64decode(
            encoded_payload + padding
        ).decode("utf-8")

        user_id, expires_at = payload.split(":")

        if int(expires_at) < int(time.time()):
            raise ValueError("Срок действия токена истёк")

        return int(user_id)

    except Exception:

        raise HTTPException(
            status_code=401,
            detail="Недействительный или просроченный токен"
        )


# ==========================================
# ПРОВЕРКА АВТОРИЗАЦИИ
# ==========================================

def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security)
):

    if credentials is None:

        raise HTTPException(
            status_code=401,
            detail="Необходима авторизация"
        )

    user_id = decode_token(credentials.credentials)

    with get_db() as connection:

        user = connection.execute("""
            SELECT id, name, email, created_at
            FROM users
            WHERE id = ?
        """, (user_id,)).fetchone()

    if user is None:

        raise HTTPException(
            status_code=401,
            detail="Пользователь не найден"
        )

    return dict(user)


# ==========================================
# МОДЕЛИ АВТОРИЗАЦИИ
# ==========================================

class RegisterRequest(BaseModel):

    name: str = Field(min_length=2, max_length=100)
    email: str = Field(min_length=5, max_length=254)
    password: str = Field(min_length=8, max_length=128)


class LoginRequest(BaseModel):

    email: str = Field(min_length=5, max_length=254)
    password: str = Field(min_length=1, max_length=128)


# ==========================================
# РЕГИСТРАЦИЯ
# ==========================================

@app.post("/auth/register")
def register(data: RegisterRequest):

    name = data.name.strip()
    email = data.email.strip().lower()

    if len(name) < 2:

        raise HTTPException(
            status_code=400,
            detail="Введите корректное имя"
        )

    if (
        "@" not in email
        or "." not in email.split("@")[-1]
        or " " in email
    ):

        raise HTTPException(
            status_code=400,
            detail="Введите корректную электронную почту"
        )

    with get_db() as connection:

        existing = connection.execute("""
            SELECT id
            FROM users
            WHERE email = ?
        """, (email,)).fetchone()

        if existing:

            raise HTTPException(
                status_code=409,
                detail="Пользователь с такой почтой уже зарегистрирован"
            )

        users_count = connection.execute("""
            SELECT COUNT(*) AS count
            FROM users
        """).fetchone()["count"]

        cursor = connection.execute("""
            INSERT INTO users (
                name,
                email,
                password_hash,
                created_at
            )
            VALUES (?, ?, ?, ?)
        """, (
            name,
            email,
            hash_password(data.password),
            datetime.now().astimezone().isoformat(timespec="seconds")
        ))

        user_id = cursor.lastrowid

        # Первый аккаунт получает старые данные.
        # Последующие аккаунты получают собственный пустой профиль.

        if users_count == 0:

            legacy_profile = connection.execute("""
                SELECT id
                FROM profiles
                WHERE user_id IS NULL
                ORDER BY id
                LIMIT 1
            """).fetchone()

            if legacy_profile:

                connection.execute("""
                    UPDATE profiles
                    SET user_id = ?, name = ?, email = ?
                    WHERE id = ?
                """, (
                    user_id,
                    name,
                    email,
                    legacy_profile["id"]
                ))

            else:

                connection.execute("""
                    INSERT INTO profiles (
                        user_id,
                        name,
                        email
                    )
                    VALUES (?, ?, ?)
                """, (user_id, name, email))

            # Перенос старых диагностик первому пользователю

            connection.execute("""
                UPDATE diagnoses
                SET user_id = ?
                WHERE user_id IS NULL
            """, (user_id,))

        else:

            connection.execute("""
                INSERT INTO profiles (
                    user_id,
                    name,
                    email
                )
                VALUES (?, ?, ?)
            """, (user_id, name, email))

    token = encode_token(user_id)

    return {
        "message": "Регистрация прошла успешно",
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user_id,
            "name": name,
            "email": email
        }
    }


# ==========================================
# АВТОРИЗАЦИЯ
# ==========================================

@app.post("/auth/login")
def login(data: LoginRequest):

    email = data.email.strip().lower()

    with get_db() as connection:

        user = connection.execute("""
            SELECT *
            FROM users
            WHERE email = ?
        """, (email,)).fetchone()

    if user is None or not verify_password(
        data.password,
        user["password_hash"]
    ):

        raise HTTPException(
            status_code=401,
            detail="Неверная электронная почта или пароль"
        )

    token = encode_token(user["id"])

    return {
        "message": "Авторизация прошла успешно",
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user["id"],
            "name": user["name"],
            "email": user["email"]
        }
    }


# ==========================================
# ТЕКУЩИЙ ПОЛЬЗОВАТЕЛЬ
# ==========================================

@app.get("/auth/me")
def get_me(user: dict = Depends(get_current_user)):

    return user


# ==========================================
# МОДЕЛИ ДАННЫХ ДИАГНОСТИКИ
# ==========================================

class CarData(BaseModel):

    description: str
    symptoms: list[str] = Field(default_factory=list)
    brand: str = ""
    model: str = ""
    year: str = ""


class AnswerRequest(BaseModel):

    description: str
    symptoms: list[str] = Field(default_factory=list)

    brand: str = ""
    model: str = ""
    year: str = ""

    history: list[dict] = Field(default_factory=list)

    current_question: str
    answer: str

    question_number: int = 1


# ==========================================
# СОХРАНЕНИЕ ДИАГНОСТИКИ
# ==========================================

def save_diagnosis(data, result, user_id):

    with get_db() as connection:

        cursor = connection.execute("""
            INSERT INTO diagnoses (
                user_id,
                created_at,
                brand,
                model,
                year,
                description,
                symptoms,
                history,
                result
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            user_id,
            datetime.now().astimezone().isoformat(timespec="seconds"),
            data.brand,
            data.model,
            data.year,
            data.description,
            json.dumps(data.symptoms, ensure_ascii=False),
            json.dumps(data.history, ensure_ascii=False),
            json.dumps(result, ensure_ascii=False)
        ))

        return cursor.lastrowid


# ==========================================
# ОБРАЩЕНИЕ К QWEN
# ==========================================

def ask_qwen(messages):

    try:

        response = requests.post(
            OLLAMA_URL,
            json={
                "model": MODEL,
                "messages": messages,
                "format": "json",
                "stream": False,
                "think": False,
                "options": {
                    "temperature": 0.2
                }
            },
            timeout=180
        )

        response.raise_for_status()

        result = response.json()

        content = result.get("message", {}).get("content", "")

        print("\n========== ОТВЕТ QWEN ==========")
        print("Модель:", result.get("model"))
        print("Содержимое:", repr(content))
        print("================================\n")

        if not content or not content.strip():

            raise ValueError("Qwen вернула пустой ответ")

        parsed = json.loads(content)

        if not isinstance(parsed, dict):

            raise ValueError("Ответ должен быть JSON-объектом")

        return parsed

    except requests.RequestException as error:

        raise HTTPException(
            status_code=503,
            detail=f"Ошибка подключения к Ollama: {error}"
        )

    except (ValueError, json.JSONDecodeError) as error:

        raise HTTPException(
            status_code=500,
            detail=f"Ошибка обработки ответа нейросети: {error}"
        )


# ==========================================
# ПРОВЕРКА ВОПРОСА
# ==========================================

def validate_question(question):

    required_fields = [
        "topic",
        "title",
        "subtitle",
        "options",
        "tip"
    ]

    for field in required_fields:

        if field not in question:

            raise HTTPException(
                status_code=500,
                detail=f"В ответе отсутствует поле: {field}"
            )

    if not isinstance(question["options"], list):

        raise HTTPException(
            status_code=500,
            detail="Варианты ответа должны быть списком"
        )

    if not 3 <= len(question["options"]) <= 5:

        raise HTTPException(
            status_code=500,
            detail="Количество вариантов ответа должно быть от 3 до 5"
        )

    if not all(
        isinstance(option, str) and option.strip()
        for option in question["options"]
    ):

        raise HTTPException(
            status_code=500,
            detail="Некорректные варианты ответа"
        )

    for field in ["topic", "title", "subtitle", "tip"]:

        if not isinstance(question[field], str) or not question[field].strip():

            raise HTTPException(
                status_code=500,
                detail=f"Некорректное поле: {field}"
            )


# ==========================================
# ПРОВЕРКА ИТОГОВОГО ЗАКЛЮЧЕНИЯ
# ==========================================

def validate_result(result):

    if not isinstance(result, dict):

        raise HTTPException(
            status_code=500,
            detail="Результат диагностики должен быть объектом"
        )

    required_fields = [
        "summary",
        "possible_causes",
        "recommendations",
        "urgency",
        "disclaimer"
    ]

    for field in required_fields:

        if field not in result:

            raise HTTPException(
                status_code=500,
                detail=f"В заключении отсутствует поле: {field}"
            )

    for field in ["summary", "disclaimer"]:

        if not isinstance(result[field], str) or not result[field].strip():

            raise HTTPException(
                status_code=500,
                detail=f"Некорректное поле заключения: {field}"
            )

    for field in ["possible_causes", "recommendations"]:

        if not isinstance(result[field], list) or not result[field]:

            raise HTTPException(
                status_code=500,
                detail=f"Поле {field} должно содержать список"
            )

        if not all(
            isinstance(item, str) and item.strip()
            for item in result[field]
        ):

            raise HTTPException(
                status_code=500,
                detail=f"Некорректный список: {field}"
            )

    if result["urgency"] not in ["Низкая", "Средняя", "Высокая"]:

        raise HTTPException(
            status_code=500,
            detail="Некорректный уровень срочности"
        )


# ==========================================
# ПОДГОТОВКА ИСТОРИИ ДИАЛОГА
# ==========================================

def build_history(data):

    history_text = ""

    previous_history = data.history.copy()

    if previous_history:

        last_item = previous_history[-1]

        if (
            last_item.get("question") == data.current_question
            and last_item.get("answer") == data.answer
        ):

            previous_history = previous_history[:-1]

    for item in previous_history:

        history_text += (
            f"\nВопрос: {item.get('question', '')}"
            f"\nОтвет: {item.get('answer', '')}\n"
        )

    return history_text


# ==========================================
# СОХРАНЕНИЕ ИТОГОВОЙ ДИАГНОСТИКИ
# ==========================================

def generate_final_result(data, user_id):

    history_text = build_history(data)

    conversation = f"""
АВТОМОБИЛЬ:

Марка: {data.brand}
Модель: {data.model}
Год выпуска: {data.year}

ПЕРВОНАЧАЛЬНОЕ ОПИСАНИЕ:

{data.description}

ВЫБРАННЫЕ СИМПТОМЫ:

{", ".join(data.symptoms)}

ИСТОРИЯ ВОПРОСОВ И ОТВЕТОВ:

{history_text}

ПОСЛЕДНИЙ ВОПРОС:

{data.current_question}

ПОСЛЕДНИЙ ОТВЕТ:

{data.answer}
"""

    system_prompt = """
Ты — автомобильный диагност системы АвтоПомощник.

Опрос пользователя завершён.
Новых вопросов задавать нельзя.

Сформируй предварительное диагностическое заключение.

СТРОГИЕ ПРАВИЛА:

1. Не придумывай результаты технических проверок.
2. Не выдавай предположения за подтверждённые неисправности.
3. Учитывай марку, модель и год автомобиля.
4. Учитывай первоначальное описание проблемы.
5. Учитывай все ответы пользователя.
6. Указывай только обоснованные вероятные причины.
7. Не предлагай опасные самостоятельные проверки.
8. Не рекомендуй продолжать движение при признаках опасной неисправности.
9. Если информации недостаточно, прямо укажи это.
10. Не задавай дополнительных вопросов.

Верни JSON:

{
    "summary": "Краткое описание ситуации",
    "possible_causes": [
        "Вероятная причина 1",
        "Вероятная причина 2"
    ],
    "recommendations": [
        "Практическая рекомендация 1",
        "Практическая рекомендация 2"
    ],
    "urgency": "Низкая",
    "disclaimer": "Предварительная оценка не заменяет полноценную диагностику в автосервисе."
}

Уровень срочности:
Низкая, Средняя или Высокая.

Не добавляй текст за пределами JSON.
"""

    result = ask_qwen([
        {
            "role": "system",
            "content": system_prompt
        },
        {
            "role": "user",
            "content": conversation
        }
    ])

    validate_result(result)

    diagnosis_id = save_diagnosis(data, result, user_id)

    print(f"Диагностика сохранена. ID: {diagnosis_id}")

    return {
        "done": True,
        "diagnosis_id": diagnosis_id,
        "result": result
    }


# ==========================================
# ПРОВЕРКА СЕРВЕРА
# ==========================================

@app.get("/")
def home():

    return {
        "status": "ok",
        "message": "Сервер АвтоПомощник работает",
        "model": MODEL,
        "max_questions": MAX_QUESTIONS,
        "database": str(DB_PATH)
    }


# ==========================================
# НАЧАЛО ДИАГНОСТИКИ
# ==========================================

@app.post("/diagnosis/start")
def start_diagnosis(
    car: CarData,
    user: dict = Depends(get_current_user)
):

    car_info = f"""
ИНФОРМАЦИЯ ОБ АВТОМОБИЛЕ:

Описание проблемы:
{car.description}

Выбранные симптомы:
{", ".join(car.symptoms)}

Марка:
{car.brand}

Модель:
{car.model}

Год выпуска:
{car.year}
"""

    system_prompt = """
Ты — автомобильный диагност системы АвтоПомощник.

Твоя задача — собрать информацию о неисправности автомобиля
с помощью последовательных уточняющих вопросов.

ПРАВИЛА:

1. Задавай только один вопрос за раз.
2. Не ставь окончательный диагноз по недостаточным данным.
3. Каждый вопрос должен помогать различить возможные причины.
4. Предлагай от 3 до 5 вариантов ответа.
5. Варианты должны описывать наблюдаемые водителем симптомы.
6. Не проси пользователя определять состояние технических узлов.
7. Не используй сложные технические термины без необходимости.
8. Не повторяй информацию, уже указанную пользователем.
9. Не предлагай опасные проверки и самостоятельный ремонт.
10. Учитывай марку, модель, год выпуска и описание проблемы.

Не задавай вопрос, ответ на который уже содержится
в первоначальном описании пользователя.

Верни JSON:

{
    "topic": "Краткая тема вопроса",
    "title": "Текст вопроса",
    "subtitle": "Краткое пояснение",
    "options": [
        "Наблюдаемый симптом 1",
        "Наблюдаемый симптом 2",
        "Наблюдаемый симптом 3"
    ],
    "tip": "Полезная подсказка пользователю"
}

Не добавляй текст за пределами JSON.
"""

    question = ask_qwen([
        {
            "role": "system",
            "content": system_prompt
        },
        {
            "role": "user",
            "content": car_info
        }
    ])

    validate_question(question)

    return question


# ==========================================
# ОБРАБОТКА ОТВЕТОВ
# ==========================================

@app.post("/diagnosis/answer")
def process_answer(
    data: AnswerRequest,
    user: dict = Depends(get_current_user)
):

    user_id = user["id"]

    answered_questions = max(
        len(data.history),
        data.question_number - 1
    )

    print(
        f"Отвечено вопросов: {answered_questions}. "
        f"Максимум: {MAX_QUESTIONS}"
    )

    if answered_questions >= MAX_QUESTIONS:

        print("Достигнут лимит вопросов. Формируем заключение.")

        return generate_final_result(data, user_id)

    history_text = build_history(data)

    conversation = f"""
ИНФОРМАЦИЯ ОБ АВТОМОБИЛЕ:

Марка: {data.brand}
Модель: {data.model}
Год выпуска: {data.year}

ПЕРВОНАЧАЛЬНОЕ ОПИСАНИЕ ПРОБЛЕМЫ:

{data.description}

ВЫБРАННЫЕ СИМПТОМЫ:

{", ".join(data.symptoms)}

ИСТОРИЯ ПРЕДЫДУЩИХ ВОПРОСОВ И ОТВЕТОВ:

{history_text}

ПОСЛЕДНИЙ ВОПРОС:

{data.current_question}

ПОСЛЕДНИЙ ОТВЕТ ПОЛЬЗОВАТЕЛЯ:

{data.answer}

СЛЕДУЮЩИЙ ВОПРОС ПО СЧЁТУ:

{answered_questions + 1}
"""

    system_prompt = f"""
Ты — автомобильный диагност системы АвтоПомощник.

Твоя задача — анализировать симптомы автомобиля
и определять, достаточно ли информации
для предварительного заключения.

ПРАВИЛА:

1. Не повторяй уже заданные вопросы.
2. Не спрашивай повторно то, на что пользователь ответил.
3. Каждый новый вопрос должен уточнять конкретную причину.
4. Задавай только один вопрос за раз.
5. Предлагай от 3 до 5 вариантов ответа.
6. Каждый вариант должен описывать наблюдаемый симптом.
7. Не предлагай опасные проверки и самостоятельный ремонт.
8. Не выдавай предположение за установленный диагноз.
9. Не придумывай результаты проверок.
10. Не проси пользователя самостоятельно определять
    неисправность технических деталей.

Максимальное количество вопросов — {MAX_QUESTIONS}.
Пользователь ответил на {answered_questions} вопросов.

Если информации достаточно, заверши диагностику.

Если информации недостаточно, но лимит ещё не достигнут,
можешь задать следующий вопрос.

Если продолжаешь опрос, верни:

{{
    "done": false,
    "topic": "Краткая тема вопроса",
    "title": "Текст следующего вопроса",
    "subtitle": "Краткое пояснение",
    "options": [
        "Наблюдаемый симптом 1",
        "Наблюдаемый симптом 2",
        "Наблюдаемый симптом 3"
    ],
    "tip": "Полезная подсказка"
}}

Если завершаешь диагностику, верни:

{{
    "done": true,
    "result": {{
        "summary": "Краткое описание ситуации",
        "possible_causes": [
            "Возможная причина 1"
        ],
        "recommendations": [
            "Рекомендация 1"
        ],
        "urgency": "Средняя",
        "disclaimer": "Предварительная оценка, не заменяющая осмотр специалиста"
    }}
}}

Не добавляй текст за пределами JSON.
"""

    answer_result = ask_qwen([
        {
            "role": "system",
            "content": system_prompt
        },
        {
            "role": "user",
            "content": conversation
        }
    ])

    if "done" not in answer_result:

        raise HTTPException(
            status_code=500,
            detail="В ответе Qwen отсутствует поле done"
        )

    if not isinstance(answer_result["done"], bool):

        raise HTTPException(
            status_code=500,
            detail="Поле done должно иметь значение true или false"
        )

    if answer_result["done"] is False:

        if answered_questions + 1 > MAX_QUESTIONS:

            return generate_final_result(data, user_id)

        validate_question(answer_result)

    else:

        if "result" not in answer_result:

            raise HTTPException(
                status_code=500,
                detail="Qwen не вернула заключение диагностики"
            )

        validate_result(answer_result["result"])

        diagnosis_id = save_diagnosis(
            data,
            answer_result["result"],
            user_id
        )

        print(f"Диагностика сохранена. ID: {diagnosis_id}")

        answer_result["diagnosis_id"] = diagnosis_id

    return answer_result


# ==========================================
# ИСТОРИЯ ДИАГНОСТИКИ
# ==========================================

@app.get("/diagnosis/history")
def get_diagnosis_history(
    user: dict = Depends(get_current_user)
):

    with get_db() as connection:

        rows = connection.execute("""
            SELECT
                id,
                created_at,
                brand,
                model,
                year,
                description,
                result
            FROM diagnoses
            WHERE user_id = ?
            ORDER BY id DESC
        """, (user["id"],)).fetchall()

    diagnoses = []

    for row in rows:

        item = dict(row)
        item["result"] = json.loads(item["result"])

        diagnoses.append(item)

    return {
        "count": len(diagnoses),
        "diagnoses": diagnoses
    }


# ==========================================
# ПОДРОБНОСТИ ДИАГНОСТИКИ
# ==========================================

@app.get("/diagnosis/history/{diagnosis_id}")
def get_diagnosis_details(
    diagnosis_id: int,
    user: dict = Depends(get_current_user)
):

    with get_db() as connection:

        row = connection.execute("""
            SELECT *
            FROM diagnoses
            WHERE id = ? AND user_id = ?
        """, (diagnosis_id, user["id"])).fetchone()

    if row is None:

        raise HTTPException(
            status_code=404,
            detail="Диагностика не найдена"
        )

    item = dict(row)

    item["symptoms"] = json.loads(item["symptoms"])
    item["history"] = json.loads(item["history"])
    item["result"] = json.loads(item["result"])

    return item


# ==========================================
# ПРОФИЛЬ ПОЛЬЗОВАТЕЛЯ
# ==========================================

@app.get("/profile")
def get_profile(
    user: dict = Depends(get_current_user)
):

    with get_db() as connection:

        row = connection.execute("""
            SELECT
                id,
                name,
                email,
                primary_brand,
                primary_model,
                primary_year
            FROM profiles
            WHERE user_id = ?
        """, (user["id"],)).fetchone()

    if row is None:

        raise HTTPException(
            status_code=404,
            detail="Профиль не найден"
        )

    return dict(row)


@app.put("/profile")
def update_profile(
    profile: dict,
    user: dict = Depends(get_current_user)
):

    allowed_fields = {
        "name",
        "email",
        "primary_brand",
        "primary_model",
        "primary_year"
    }

    updates = {
        key: value
        for key, value in profile.items()
        if key in allowed_fields
    }

    if not updates:

        raise HTTPException(
            status_code=400,
            detail="Нет данных для обновления профиля"
        )

    for key, value in updates.items():

        if not isinstance(value, str):

            raise HTTPException(
                status_code=400,
                detail=f"Поле {key} должно быть текстом"
            )

        if len(value) > 254:

            raise HTTPException(
                status_code=400,
                detail=f"Слишком длинное значение поля {key}"
            )

    if "email" in updates:

        updates["email"] = updates["email"].strip().lower()

        if (
            "@" not in updates["email"]
            or "." not in updates["email"].split("@")[-1]
            or " " in updates["email"]
        ):

            raise HTTPException(
                status_code=400,
                detail="Некорректная электронная почта"
            )

    if "name" in updates:

        updates["name"] = updates["name"].strip()

        if len(updates["name"]) < 2:

            raise HTTPException(
                status_code=400,
                detail="Имя должно содержать минимум 2 символа"
            )

    query = ", ".join(
        f"{key} = ?" for key in updates
    )

    values = list(updates.values())

    with get_db() as connection:

        if "email" in updates:

            connection.execute("""
                UPDATE users
                SET email = ?
                WHERE id = ?
            """, (updates["email"], user["id"]))

        if "name" in updates:

            connection.execute("""
                UPDATE users
                SET name = ?
                WHERE id = ?
            """, (updates["name"], user["id"]))

        connection.execute(
            f"""
            UPDATE profiles
            SET {query}
            WHERE user_id = ?
            """,
            values + [user["id"]]
        )

        row = connection.execute("""
            SELECT
                id,
                name,
                email,
                primary_brand,
                primary_model,
                primary_year
            FROM profiles
            WHERE user_id = ?
        """, (user["id"],)).fetchone()

    return dict(row)


# ==========================================
# ПРОВЕРКА РАБОТЫ QWEN
# ==========================================

@app.post("/test-ai")
def test_ai():

    try:

        response = requests.post(
            OLLAMA_URL,
            json={
                "model": MODEL,
                "messages": [
                    {
                        "role": "user",
                        "content": (
                            "Автомобиль не заводится. "
                            "При повороте ключа слышны частые щелчки. "
                            "Назови наиболее вероятные причины."
                        )
                    }
                ],
                "stream": False,
                "think": False
            },
            timeout=180
        )

        response.raise_for_status()

        result = response.json()

        return {
            "answer": result.get("message", {}).get("content", "")
        }

    except requests.RequestException as error:

        raise HTTPException(
            status_code=503,
            detail=f"Ошибка подключения к Ollama: {error}"
        )
