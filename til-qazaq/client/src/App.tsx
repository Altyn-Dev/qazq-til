import React, { useMemo, useState } from "react";
import "./style.css";

type Level = "A1" | "A2" | "B1";
type Role = "student" | "editor";
type Screen =
  | "home"
  | "dictionary"
  | "flashcards"
  | "exercises"
  | "tests"
  | "stats"
  | "phrasebook"
  | "favorites";

interface WordItem {
  id: number;
  kk: string;
  ru: string;
  transcription: string;
  level: Level;
  category: string;
  exampleKk: string;
  exampleRu: string;
  isWordOfDay?: boolean;
}

interface QuestionItem {
  id: number;
  kind: "exercise" | "test";
  level: Level;
  title: string;
  prompt: string;
  options: string[];
  correctIndex: number;
}

const INITIAL_WORDS: WordItem[] = [
  {
    id: 1,
    kk: "Рақмет",
    ru: "Спасибо",
    transcription: "[рақмет]",
    level: "A1",
    category: "Вежливость",
    exampleKk: "Көмегіңізге үлкен рақмет!",
    exampleRu: "Большое спасибо за вашу помощь!",
    isWordOfDay: true,
  },
  {
    id: 2,
    kk: "Сәлем",
    ru: "Привет",
    transcription: "[сәлем]",
    level: "A1",
    category: "Приветствия",
    exampleKk: "Сәлем! Қалың қалай?",
    exampleRu: "Привет! Как дела?",
  },
  {
    id: 3,
    kk: "Кітап",
    ru: "Книга",
    transcription: "[кітап]",
    level: "A1",
    category: "Учёба",
    exampleKk: "Мен қазақ тілі кітабын оқимын.",
    exampleRu: "Я читаю книгу казахского языка.",
  },
  {
    id: 4,
    kk: "Дәрігер",
    ru: "Врач",
    transcription: "[дәрігер]",
    level: "A2",
    category: "Профессии",
    exampleKk: "Ол — тәжірибелі дәрігер.",
    exampleRu: "Он — опытный врач.",
  },
  {
    id: 5,
    kk: "Қала",
    ru: "Город",
    transcription: "[қала]",
    level: "A1",
    category: "Путешествия",
    exampleKk: "Бұл өте әдемі қала.",
    exampleRu: "Это очень красивый город.",
  },
  {
    id: 6,
    kk: "Тәжірибе",
    ru: "Опыт / Практика",
    transcription: "[тәжірибе]",
    level: "B1",
    category: "Учёба",
    exampleKk: "Жаңа тәжірибе жинау маңызды.",
    exampleRu: "Важно набирать новый опыт.",
  },
];

const QUESTIONS: QuestionItem[] = [
  {
    id: 1,
    kind: "exercise",
    level: "A1",
    title: "Упражнение 1 · Приветствие",
    prompt: "Выберите правильный перевод слова «Сәлем»:",
    options: ["До свидания", "Привет", "Пожалуйста", "Вода"],
    correctIndex: 1,
  },
  {
    id: 2,
    kind: "exercise",
    level: "A1",
    title: "Упражнение 2 · Казахский алфавит",
    prompt: "Какая буква относится к специфическим буквам казахского алфавита?",
    options: ["Қ", "Ф", "Ц", "Щ"],
    correctIndex: 0,
  },
  {
    id: 3,
    kind: "test",
    level: "A1",
    title: "Тест A1 · Базовый словарь",
    prompt: "Как переводится «Кітап»?",
    options: ["Стол", "Книга", "Школа", "Друг"],
    correctIndex: 1,
  },
  {
    id: 4,
    kind: "test",
    level: "A2",
    title: "Тест A2 · Лексика и смысл",
    prompt: "Что означает словосочетание «үлкен рақмет»?",
    options: ["Доброе утро", "Большое спасибо", "Я не знаю", "Скоро увидимся"],
    correctIndex: 1,
  },
];

const PHRASEBOOK = [
  { kk: "Қалың қалай?", ru: "Как твои дела?", ctx: "Неформально" },
  { kk: "Кешіріңіз, қалай өтуге болады?", ru: "Извините, как пройти?", ctx: "Город" },
  { kk: "Маған көмектесіңізші", ru: "Помогите мне, пожалуйста", ctx: "Помощь" },
];

export default function App() {
  const [screen, setScreen] = useState<Screen>("home");
  const [role, setRole] = useState<Role>("student");
  const [streakDays, setStreakDays] = useState<number>(3);
  const [words, setWords] = useState<WordItem[]>(INITIAL_WORDS);
  const [favorites, setFavorites] = useState<number[]>([1, 2]);
  const [completedIds, setCompletedIds] = useState<number[]>([]);

  // Поиск, фильтр, сортировка в Словаре
  const [search, setSearch] = useState("");
  const [levelFilter, setLevelFilter] = useState<"ALL" | Level>("ALL");
  const [sortBy, setSortBy] = useState<"kk" | "ru" | "level">("kk");

  // CRUD форма для редактора (роль editor)
  const [editingId, setEditingId] = useState<number | null>(null);
  const [kkInput, setKkInput] = useState("");
  const [ruInput, setRuInput] = useState("");
  const [levelInput, setLevelInput] = useState<Level>("A1");
  const [categoryInput, setCategoryInput] = useState("Базовое");
  const [formError, setFormError] = useState("");

  // Карточки
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  // Упражнения и тесты
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});

  const wordOfDay = useMemo(
    () => words.find((w) => w.isWordOfDay) || words[0],
    [words]
  );

  const filteredWords = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = words.filter((w) => {
      const matchesQuery =
        !q ||
        w.kk.toLowerCase().includes(q) ||
        w.ru.toLowerCase().includes(q) ||
        w.category.toLowerCase().includes(q);
      const matchesLevel = levelFilter === "ALL" || w.level === levelFilter;
      return matchesQuery && matchesLevel;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "ru") return a.ru.localeCompare(b.ru, "ru");
      if (sortBy === "level") return a.level.localeCompare(b.level);
      return a.kk.localeCompare(b.kk, "kk");
    });
  }, [words, search, levelFilter, sortBy]);

  function speakKazakh(text: string) {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = "kk-KZ";
      window.speechSynthesis.speak(utter);
    }
  }

  function toggleFavorite(id: number) {
    setFavorites((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function handleSaveWord(e: React.FormEvent) {
    e.preventDefault();
    if (role !== "editor") {
      setFormError("Недостаточно прав: добавлять и изменять слова может только роль Editor.");
      return;
    }
    if (!kkInput.trim() || !ruInput.trim()) {
      setFormError("Заполните оба поля: слово на казахском и перевод.");
      return;
    }
    setFormError("");

    if (editingId !== null) {
      setWords((prev) =>
        prev.map((w) =>
          w.id === editingId
            ? {
                ...w,
                kk: kkInput.trim(),
                ru: ruInput.trim(),
                level: levelInput,
                category: categoryInput.trim() || "Общее",
              }
            : w
        )
      );
      setEditingId(null);
    } else {
      const nextId = Math.max(0, ...words.map((w) => w.id)) + 1;
      setWords((prev) => [
        ...prev,
        {
          id: nextId,
          kk: kkInput.trim(),
          ru: ruInput.trim(),
          transcription: `[${kkInput.trim().toLowerCase()}]`,
          level: levelInput,
          category: categoryInput.trim() || "Общее",
          exampleKk: `${kkInput.trim()} — мысал.`,
          exampleRu: `${ruInput.trim()} — пример.`,
        },
      ]);
    }
    setKkInput("");
    setRuInput("");
  }

  function startEditWord(w: WordItem) {
    if (role !== "editor") return;
    setEditingId(w.id);
    setKkInput(w.kk);
    setRuInput(w.ru);
    setLevelInput(w.level);
    setCategoryInput(w.category);
    setFormError("");
  }

  function deleteWord(id: number) {
    if (role !== "editor") return;
    setWords((prev) => prev.filter((w) => w.id !== id));
    setFavorites((prev) => prev.filter((fid) => fid !== id));
  }

  function handleAnswer(q: QuestionItem, optionIdx: number) {
    setSelectedAnswers((prev) => ({ ...prev, [q.id]: optionIdx }));
    if (optionIdx === q.correctIndex && !completedIds.includes(q.id)) {
      setCompletedIds((prev) => [...prev, q.id]);
      setStreakDays((d) => d + (completedIds.length === 0 ? 1 : 0));
    }
  }

  const activeFlashcard = words[cardIdx % words.length];

  return (
    <div className="app-shell">
      <main className="content-area">
        {/* Верхняя шапка в стиле макета */}
        <header className="top-header">
          <div className="brand-group" onClick={() => setScreen("home")} style={{ cursor: "pointer" }}>
            <div className="brand-badge">ә</div>
            <span className="brand-title">Til Qazaq</span>
          </div>
          <div className="header-actions">
            <div className="streak-pill">🔥 {streakDays} дня подряд</div>
            <button
              type="button"
              className="role-btn"
              title="Переключение роли для проверки RBAC"
              onClick={() => {
                setRole((r) => (r === "student" ? "editor" : "student"));
                setFormError("");
              }}
            >
              {role === "editor" ? "Editor" : "Student"}
            </button>
          </div>
        </header>

        {screen === "home" && (
          <>
            <h1 className="greeting-title">Сәлем!</h1>
            <p className="greeting-subtitle">Готовы попрактиковаться в казахском?</p>

            {/* Главный баннер УРОК 01 / A1 */}
            <section className="hero-lesson-card">
              <div className="hero-lesson-meta">УРОК 01 / A1</div>
              <h2 className="hero-lesson-title">Первые слова</h2>
              <p className="hero-lesson-desc">Приветствия и знакомство</p>
              <button
                type="button"
                className="hero-cta-btn"
                onClick={() => {
                  setFlipped(false);
                  setScreen("flashcards");
                }}
              >
                Начать урок <span>→</span>
              </button>
              <div className="hero-letter-art" aria-hidden="true">
                <span className="hero-letter-q">Қ</span>
              </div>
            </section>

            {/* Разделы практики 3x2 */}
            <div className="section-head">
              <h3 className="section-title">Разделы практики</h3>
              <span className="section-counter">6 РАЗДЕЛОВ</span>
            </div>

            <div className="modules-grid">
              <button type="button" className="module-tile" onClick={() => setScreen("dictionary")}>
                <div className="module-icon-box" style={{ background: "#e5f4ec" }}>📖</div>
                <span className="module-label">Словарь</span>
              </button>

              <button
                type="button"
                className="module-tile"
                onClick={() => {
                  setFlipped(false);
                  setScreen("flashcards");
                }}
              >
                <div className="module-icon-box" style={{ background: "#f5ead6" }}>🗂️</div>
                <span className="module-label">Карточки</span>
              </button>

              <button type="button" className="module-tile" onClick={() => setScreen("exercises")}>
                <div className="module-icon-box" style={{ background: "#ece6fa" }}>✏️</div>
                <span className="module-label">Упражнения</span>
              </button>

              <button type="button" className="module-tile" onClick={() => setScreen("tests")}>
                <div className="module-icon-box" style={{ background: "#f9e4e4" }}>📋</div>
                <span className="module-label">Тесты</span>
              </button>

              <button type="button" className="module-tile" onClick={() => setScreen("stats")}>
                <div className="module-icon-box" style={{ background: "#e2eef9" }}>📊</div>
                <span className="module-label">Статистика</span>
              </button>

              <button type="button" className="module-tile" onClick={() => setScreen("phrasebook")}>
                <div className="module-icon-box" style={{ background: "#e9f0df" }}>💬</div>
                <span className="module-label">Разговорник</span>
              </button>
            </div>

            {/* Слово дня */}
            <section className="word-of-day-card">
              <div>
                <div className="wod-kicker">СЛОВО ДНЯ</div>
                <div className="wod-row">
                  <span className="wod-kk">{wordOfDay.kk}</span>
                  <span className="wod-ru">· {wordOfDay.ru}</span>
                </div>
              </div>
              <button
                type="button"
                className="audio-circle-btn"
                aria-label="Озвучить слово дня"
                onClick={() => speakKazakh(wordOfDay.kk)}
              >
                🔊
              </button>
            </section>
          </>
        )}

        {screen === "dictionary" && (
          <section>
            <div className="sub-top-bar">
              <button type="button" className="back-btn" onClick={() => setScreen("home")}>← Назад</button>
              <strong>Словарь ({filteredWords.length})</strong>
            </div>

            <div className="card-box">
              <input
                className="input-field"
                placeholder="Поиск по казахскому, русскому или теме..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <div className="controls-row">
                <select
                  className="select-field"
                  value={levelFilter}
                  onChange={(e) => setLevelFilter(e.target.value as "ALL" | Level)}
                >
                  <option value="ALL">Все уровни</option>
                  <option value="A1">Уровень A1</option>
                  <option value="A2">Уровень A2</option>
                  <option value="B1">Уровень B1</option>
                </select>

                <select
                  className="select-field"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as "kk" | "ru" | "level")}
                >
                  <option value="kk">Сорт: Қазақша (А–Я)</option>
                  <option value="ru">Сорт: Русский (А–Я)</option>
                  <option value="level">Сорт: Уровень</option>
                </select>
              </div>
            </div>

            {/* Форма CRUD (активна для роли editor, для student выводит уведомление о правах) */}
            <form className="card-box" onSubmit={handleSaveWord}>
              <div style={{ fontWeight: 700, marginBottom: 8 }}>
                {editingId !== null ? "Редактировать слово (CRUD)" : "Добавить слово (CRUD)"} · Роль: {role}
              </div>
              <div className="controls-row" style={{ marginTop: 0, marginBottom: 8 }}>
                <input
                  className="input-field"
                  placeholder="Слово (қазақша)"
                  value={kkInput}
                  onChange={(e) => setKkInput(e.target.value)}
                />
                <input
                  className="input-field"
                  placeholder="Перевод"
                  value={ruInput}
                  onChange={(e) => setRuInput(e.target.value)}
                />
              </div>
              <div className="controls-row" style={{ marginTop: 0, marginBottom: 10 }}>
                <select
                  className="select-field"
                  value={levelInput}
                  onChange={(e) => setLevelInput(e.target.value as Level)}
                >
                  <option value="A1">A1</option>
                  <option value="A2">A2</option>
                  <option value="B1">B1</option>
                </select>
                <input
                  className="input-field"
                  placeholder="Категория"
                  value={categoryInput}
                  onChange={(e) => setCategoryInput(e.target.value)}
                />
              </div>
              <button type="submit" className="primary-btn" style={{ width: "100%" }}>
                {editingId !== null ? "Сохранить изменения" : "Добавить слово"}
              </button>
              {formError && <div className="error-text">{formError}</div>}
            </form>

            {filteredWords.map((w) => {
              const isFav = favorites.includes(w.id);
              return (
                <div key={w.id} className="card-box">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div>
                      <strong style={{ fontSize: 18 }}>{w.kk}</strong>{" "}
                      <span style={{ color: "var(--text-muted)", fontSize: 13 }}>{w.transcription}</span>
                      <div style={{ fontSize: 14 }}>
                        {w.ru} · <em>{w.level} · {w.category}</em>
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: 6 }}>
                      <button type="button" className="secondary-btn" onClick={() => speakKazakh(w.kk)}>🔊</button>
                      <button type="button" className="secondary-btn" onClick={() => toggleFavorite(w.id)}>
                        {isFav ? "★" : "☆"}
                      </button>
                    </div>
                  </div>
                  <div style={{ marginTop: 8, fontSize: 13, color: "var(--text-muted)" }}>
                    {w.exampleKk} — {w.exampleRu}
                  </div>
                  {role === "editor" && (
                    <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                      <button type="button" className="secondary-btn" onClick={() => startEditWord(w)}>
                        Изменить
                      </button>
                      <button type="button" className="danger-btn" onClick={() => deleteWord(w.id)}>
                        Удалить
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </section>
        )}

        {screen === "flashcards" && activeFlashcard && (
          <section>
            <div className="sub-top-bar">
              <button type="button" className="back-btn" onClick={() => setScreen("home")}>← Назад</button>
              <strong>Карточка {(cardIdx % words.length) + 1} / {words.length}</strong>
            </div>

            <div className="flashcard-stage" onClick={() => setFlipped((f) => !f)}>
              <div style={{ fontSize: 12, color: "var(--lime-cta)", fontWeight: 700 }}>
                {activeFlashcard.level} · {flipped ? "ПЕРЕВОД" : "ҚАЗАҚ ТІЛІ"}
              </div>
              <div style={{ fontSize: 32, fontWeight: 800 }}>
                {flipped ? activeFlashcard.ru : activeFlashcard.kk}
              </div>
              <div style={{ fontSize: 14, opacity: 0.85 }}>
                {flipped ? activeFlashcard.exampleRu : activeFlashcard.transcription}
              </div>
              <div style={{ fontSize: 12, opacity: 0.7, marginTop: 6 }}>
                Нажмите на карточку, чтобы перевернуть
              </div>
            </div>

            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" className="secondary-btn" onClick={() => speakKazakh(activeFlashcard.kk)}>
                🔊 Озвучить
              </button>
              <button type="button" className="secondary-btn" onClick={() => toggleFavorite(activeFlashcard.id)}>
                {favorites.includes(activeFlashcard.id) ? "★ В избранном" : "☆ В избранное"}
              </button>
              <button
                type="button"
                className="primary-btn"
                style={{ flex: 1 }}
                onClick={() => {
                  setFlipped(false);
                  setCardIdx((i) => i + 1);
                }}
              >
                Следующая →
              </button>
            </div>
          </section>
        )}

        {(screen === "exercises" || screen === "tests") && (
          <section>
            <div className="sub-top-bar">
              <button type="button" className="back-btn" onClick={() => setScreen("home")}>← Назад</button>
              <strong>{screen === "exercises" ? "Упражнения" : "Тесты"}</strong>
            </div>

            {QUESTIONS.filter((q) =>
              screen === "exercises" ? q.kind === "exercise" : q.kind === "test"
            ).map((q) => {
              const chosen = selectedAnswers[q.id];
              return (
                <div key={q.id} className="card-box">
                  <div style={{ fontSize: 12, color: "var(--text-muted)", fontWeight: 700 }}>
                    {q.title} · {q.level}
                  </div>
                  <h4 style={{ margin: "6px 0 12px" }}>{q.prompt}</h4>
                  {q.options.map((opt, idx) => {
                    let cls = "option-btn";
                    if (chosen !== undefined) {
                      if (idx === q.correctIndex) cls += " correct";
                      else if (idx === chosen) cls += " wrong";
                    }
                    return (
                      <button
                        key={opt}
                        type="button"
                        className={cls}
                        onClick={() => handleAnswer(q, idx)}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </section>
        )}

        {screen === "stats" && (
          <section>
            <div className="sub-top-bar">
              <button type="button" className="back-btn" onClick={() => setScreen("home")}>← Назад</button>
              <strong>Статистика</strong>
            </div>
            <div className="card-box">
              <p><strong>Ударный режим:</strong> {streakDays} дня подряд</p>
              <p><strong>Слов в словаре:</strong> {words.length}</p>
              <p><strong>В избранном:</strong> {favorites.length}</p>
              <p><strong>Выполнено заданий/тестов:</strong> {completedIds.length} из {QUESTIONS.length}</p>
            </div>
          </section>
        )}

        {screen === "phrasebook" && (
          <section>
            <div className="sub-top-bar">
              <button type="button" className="back-btn" onClick={() => setScreen("home")}>← Назад</button>
              <strong>Разговорник</strong>
            </div>
            {PHRASEBOOK.map((p) => (
              <div key={p.kk} className="card-box">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <strong>{p.kk}</strong>
                    <div style={{ fontSize: 14, color: "var(--text-muted)" }}>{p.ru} · {p.ctx}</div>
                  </div>
                  <button type="button" className="secondary-btn" onClick={() => speakKazakh(p.kk)}>🔊</button>
                </div>
              </div>
            ))}
          </section>
        )}

        {screen === "favorites" && (
          <section>
            <div className="sub-top-bar">
              <button type="button" className="back-btn" onClick={() => setScreen("home")}>← Назад</button>
              <strong>Избранное ({favorites.length})</strong>
            </div>
            {words.filter((w) => favorites.includes(w.id)).length === 0 ? (
              <div className="card-box">Пока нет сохранённых слов. Нажмите ☆ в словаре или карточках.</div>
            ) : (
              words
                .filter((w) => favorites.includes(w.id))
                .map((w) => (
                  <div key={w.id} className="card-box">
                    <strong>{w.kk}</strong> — {w.ru} ({w.level})
                  </div>
                ))
            )}
          </section>
        )}
      </main>

      {/* Нижняя навигация в стиле макета */}
      <nav className="bottom-nav" aria-label="Основная навигация">
        <button
          type="button"
          className={`nav-item ${screen === "home" ? "active" : ""}`}
          onClick={() => setScreen("home")}
        >
          <span className="nav-pill">🏠</span>
          <span>Главная</span>
        </button>

        <button
          type="button"
          className={`nav-item ${
            ["dictionary", "flashcards", "exercises", "tests", "stats", "phrasebook"].includes(screen)
              ? "active"
              : ""
          }`}
          onClick={() => setScreen("dictionary")}
        >
          <span className="nav-pill">⊞</span>
          <span>Практика</span>
        </button>

        <button
          type="button"
          className={`nav-item ${screen === "favorites" ? "active" : ""}`}
          onClick={() => setScreen("favorites")}
        >
          <span className="nav-pill">🔖</span>
          <span>Избранное</span>
        </button>
      </nav>
    </div>
  );
}