// Runtime for the static DomisLink curriculum and student dashboard.
(function () {
    "use strict";

    const PROGRESS_KEY = "domislink.studentProgress.v1";
    const THEME_KEY = "domislink.theme";
    const XP_PER_TOPIC = 100;
    const XP_PER_QUIZ_ANSWER = 20;

    const state = {
        currentLevel: "jss1",
        currentSyllabus: "nerdc",
        currentSubject: null,
        currentTopic: null,
        currentTopicId: null,
        currentLessonText: "",
        lessonKind: null,
        syllabuses: {},
        quizzes: {},
        progress: null,
        lessonRequest: 0,
        quizRequest: 0
    };

    const byId = (id) => document.getElementById(id);

    function safeReadProgress() {
        try {
            const saved = JSON.parse(localStorage.getItem(PROGRESS_KEY) || "null");
            if (saved && typeof saved === "object") {
                return {
                    xp: Math.max(0, Number(saved.xp) || 0),
                    streak: Math.max(0, Number(saved.streak) || 0),
                    lastActivityDate: saved.lastActivityDate || null,
                    completedTopics: Array.isArray(saved.completedTopics) ? saved.completedTopics : [],
                    quizAttempts: Array.isArray(saved.quizAttempts) ? saved.quizAttempts : [],
                    recentTopics: Array.isArray(saved.recentTopics) ? saved.recentTopics : [],
                    currentLevel: saved.currentLevel || "jss1",
                    currentSyllabus: saved.currentSyllabus || "nerdc"
                };
            }
        } catch (error) {
            console.warn("Could not read saved student progress.", error);
        }

        let legacyCompleted = [];
        try {
            legacyCompleted = JSON.parse(localStorage.getItem("jss1_completed") || "[]");
        } catch (_) {
            legacyCompleted = [];
        }
        return {
            xp: Math.max(0, Number(localStorage.getItem("jss1_xp")) || 0),
            streak: Math.max(0, Number(localStorage.getItem("jss1_dailyStreak")) || 0),
            lastActivityDate: localStorage.getItem("jss1_lastActivityDate") || null,
            completedTopics: Array.isArray(legacyCompleted) ? legacyCompleted : [],
            quizAttempts: [],
            recentTopics: [],
            currentLevel: "jss1",
            currentSyllabus: "nerdc"
        };
    }

    function persistProgress() {
        try {
            localStorage.setItem(PROGRESS_KEY, JSON.stringify(state.progress));
        } catch (error) {
            console.warn("Student progress could not be saved in this browser.", error);
        }
    }

    function sanitize(value) {
        return String(value).toLowerCase().replace(/[^a-z0-9]/g, "_");
    }

    function getTopicId(level, syllabus, subject, topic) {
        return [level, syllabus, subject, topic].map(sanitize).join("_");
    }

    function getLegacyTopicId(syllabus, subject, topic) {
        return `${syllabus}-${subject}-${topic}`;
    }

    function isTopicCompleted(topicId, syllabus, subject, topic) {
        return state.progress.completedTopics.includes(topicId) ||
            state.progress.completedTopics.includes(getLegacyTopicId(syllabus, subject, topic));
    }

    function localDateString(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");
        return `${year}-${month}-${day}`;
    }

    function recordActivity() {
        const today = localDateString(new Date());
        const last = state.progress.lastActivityDate;
        if (last !== today) {
            const yesterdayDate = new Date();
            yesterdayDate.setDate(yesterdayDate.getDate() - 1);
            const yesterday = localDateString(yesterdayDate);
            state.progress.streak = last === yesterday ? state.progress.streak + 1 : 1;
            state.progress.lastActivityDate = today;
        }
    }

    function addXP(amount) {
        state.progress.xp += amount;
        recordActivity();
        persistProgress();
        renderDashboard();
    }

    function escapeHTML(value) {
        return String(value).replace(/[&<>"']/g, (character) => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[character]);
    }

    function topicCount(level, syllabus) {
        const subjects = state.syllabuses[level]?.[syllabus]?.subjects || {};
        return Object.values(subjects).reduce((count, topics) =>
            count + (Array.isArray(topics) ? topics.length : 0), 0);
    }

    function progressForCurrentCourse() {
        const subjects = state.syllabuses[state.currentLevel]?.[state.currentSyllabus]?.subjects || {};
        let completed = 0;
        for (const [subject, topics] of Object.entries(subjects)) {
            for (const topic of topics) {
                const topicId = getTopicId(state.currentLevel, state.currentSyllabus, subject, topic);
                if (isTopicCompleted(topicId, state.currentSyllabus, subject, topic)) completed++;
            }
        }
        const total = topicCount(state.currentLevel, state.currentSyllabus);
        return { completed, total, percent: total ? Math.min(100, Math.round(completed / total * 100)) : 0 };
    }

    function renderDashboard() {
        if (!state.progress) return;
        const xp = byId("xp-display");
        const level = byId("level-display");
        const streak = byId("streak-display");
        if (xp) xp.textContent = String(state.progress.xp);
        if (level) level.textContent = `Level ${Math.floor(state.progress.xp / 500) + 1}`;
        if (streak) streak.textContent = `${state.progress.streak} 🔥`;

        const home = byId("home-view");
        if (!home) return;
        let panel = byId("dashboard-progress");
        if (!panel) {
            panel = document.createElement("section");
            panel.id = "dashboard-progress";
            panel.className = "dashboard-progress";
            home.appendChild(panel);
        }

        const courseProgress = progressForCurrentCourse();
        const selectedAttempts = state.progress.quizAttempts.filter((attempt) =>
            attempt.level === state.currentLevel && attempt.syllabus === state.currentSyllabus);
        const average = selectedAttempts.length
            ? Math.round(selectedAttempts.reduce((sum, attempt) => sum + attempt.score, 0) / selectedAttempts.length)
            : null;
        const courseName = state.syllabuses[state.currentLevel]?.[state.currentSyllabus]?.name ||
            `${state.currentLevel.toUpperCase()} · ${state.currentSyllabus.toUpperCase()}`;
        const recent = state.progress.recentTopics[0];
        const recentMarkup = recent
            ? `<div class="dashboard-next"><div><strong>Pick up where you left off</strong><p>${escapeHTML(recent.subject)} · ${escapeHTML(recent.topic)}</p></div><button type="button" class="btn-primary-sm" data-resume-topic="${escapeHTML(recent.topicId)}">Resume</button></div>`
            : `<p class="dashboard-empty">Choose a topic in Learn to begin. Your lesson and quiz progress will appear here.</p>`;
        const latestMarkup = state.progress.recentTopics.length
            ? `<ul class="dashboard-recent">${state.progress.recentTopics.slice(0, 4).map((item) =>
                `<li>${escapeHTML(item.subject)}: ${escapeHTML(item.topic)}</li>`).join("")}</ul>`
            : "";

        panel.innerHTML = `
            <div class="dashboard-heading">
                <div><p class="dashboard-eyebrow">YOUR LEARNING</p><h2>Progress overview</h2></div>
                <p class="dashboard-course">${escapeHTML(courseName)}</p>
            </div>
            <div class="dashboard-metrics">
                <article><span>Topics completed</span><strong>${courseProgress.completed}<small> / ${courseProgress.total}</small></strong></article>
                <article><span>Quiz attempts</span><strong>${selectedAttempts.length}</strong></article>
                <article><span>Average quiz score</span><strong>${average === null ? "—" : `${average}%`}</strong></article>
            </div>
            <div class="dashboard-course-progress">
                <div><strong>Course progress</strong><span>${courseProgress.percent}%</span></div>
                <div class="dashboard-progress-track" role="progressbar" aria-label="Course progress" aria-valuenow="${courseProgress.percent}" aria-valuemin="0" aria-valuemax="100"><span style="width:${courseProgress.percent}%"></span></div>
            </div>
            ${recentMarkup}
            ${latestMarkup ? `<div class="dashboard-history"><h3>Recently studied</h3>${latestMarkup}</div>` : ""}
        `;
        panel.querySelectorAll("[data-resume-topic]").forEach((button) => {
            button.addEventListener("click", () => {
                const item = state.progress.recentTopics.find((entry) => entry.topicId === button.dataset.resumeTopic);
                if (item) openRecentTopic(item);
            });
        });
    }

    function addStyles() {
        if (byId("domislink-runtime-styles")) return;
        const style = document.createElement("style");
        style.id = "domislink-runtime-styles";
        style.textContent = `
            .dashboard-progress{background:#fff;color:#1e1e2e;border-radius:20px;padding:24px;margin:20px 0;box-shadow:0 8px 24px rgba(0,0,0,.08)}
            .dashboard-heading,.dashboard-metrics,.dashboard-course-progress>div:first-child,.dashboard-next{display:flex;align-items:center;justify-content:space-between;gap:16px}
            .dashboard-heading h2{font-size:1.5rem;margin:0}.dashboard-eyebrow{font-size:.75rem;letter-spacing:.12em;color:#6c6c7a;margin:0 0 4px}
            .dashboard-course{font-size:.9rem;color:#6c6c7a;text-align:right}.dashboard-metrics{margin:20px 0}
            .dashboard-metrics article{flex:1;background:#f8f9fc;padding:16px;border-radius:14px;min-width:0}
            .dashboard-metrics article span,.dashboard-metrics article strong{display:block}.dashboard-metrics article span{font-size:.85rem;color:#6c6c7a}
            .dashboard-metrics article strong{font-size:1.7rem;margin-top:5px}.dashboard-metrics small{font-size:.95rem;color:#6c6c7a}
            .dashboard-course-progress{margin:16px 0}.dashboard-course-progress>div:first-child{margin-bottom:8px}
            .dashboard-progress-track{height:10px;background:#ececf1;border-radius:99px;overflow:hidden}.dashboard-progress-track span{height:100%;display:block;background:#d4af37;border-radius:inherit}
            .dashboard-next{border-top:1px solid #eee;padding-top:16px}.dashboard-next p,.dashboard-empty{color:#6c6c7a;margin:4px 0 0}
            .dashboard-history{margin-top:18px}.dashboard-history h3{margin:0 0 8px}.dashboard-recent{list-style:none;padding:0;color:#6c6c7a}
            .dashboard-recent li{padding:5px 0}.material-badge{display:inline-block;padding:5px 10px;border-radius:99px;background:#e8f4ec;color:#176b35;font-size:.8rem;font-weight:700;margin:0 0 12px}
            .material-badge.generated{background:#fff3cd;color:#755600}.topic-progress-note{display:block;color:#6c6c7a;font-size:.85rem;margin-top:5px}
            .btn-topic.completed:after{content:" ✓";color:#16803c}.quiz-question{background:#f8f9fc;padding:16px;border-radius:12px;margin:14px 0;color:#1e1e2e}
            .quiz-choice{display:flex;gap:10px;align-items:flex-start;padding:8px 4px;cursor:pointer}.quiz-choice input{margin-top:5px}
            .quiz-feedback{padding:12px;border-radius:10px;background:#e8f4ec;color:#176b35;margin-top:12px}.lesson-generated{white-space:pre-wrap;overflow-wrap:anywhere;color:#222}
            .theme-dark #app-container{background:#171722}.theme-dark .dashboard-progress,.theme-dark .settings-card{background:#2c2c3a;color:#fff}
            .theme-dark .dashboard-metrics article,.theme-dark .quiz-question{background:#383848;color:#fff}
            @media(max-width:600px){.dashboard-progress{padding:18px}.dashboard-heading{align-items:flex-start;flex-direction:column}.dashboard-course{text-align:left}
              .dashboard-metrics{gap:8px}.dashboard-metrics article{padding:12px 8px}.dashboard-metrics article span{font-size:.72rem}.dashboard-metrics article strong{font-size:1.3rem}}
        `;
        document.head.appendChild(style);
    }

    function switchView(viewId) {
        document.querySelectorAll(".view").forEach((view) => view.classList.add("hidden"));
        const target = byId(viewId);
        if (target) target.classList.remove("hidden");
        document.querySelectorAll(".nav-item").forEach((button) => {
            const active = button.dataset.view === viewId;
            button.classList.toggle("active", active);
            button.setAttribute("aria-current", active ? "page" : "false");
        });
        if (viewId === "home-view") renderDashboard();
        if (viewId === "syllabus-view") renderSyllabus();
    }

    function renderSyllabus() {
        const list = byId("subject-list");
        if (!list) return;
        list.replaceChildren();
        const subjects = state.syllabuses[state.currentLevel]?.[state.currentSyllabus]?.subjects;
        if (!subjects) {
            list.textContent = "Curriculum data is unavailable. Check your connection and reload.";
            return;
        }
        Object.keys(subjects).forEach((subject) => {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "btn-subject";
            button.textContent = subject;
            button.addEventListener("click", () => showTopics(subject));
            list.appendChild(button);
        });
    }

    function showTopics(subject) {
        state.currentSubject = subject;
        const title = byId("current-subject-title");
        const list = byId("topics-list");
        if (!list) return;
        title.textContent = subject;
        list.replaceChildren();
        const topics = state.syllabuses[state.currentLevel]?.[state.currentSyllabus]?.subjects?.[subject] || [];
        if (!topics.length) {
            list.textContent = "No topics are available for this subject.";
        } else {
            topics.forEach((topic) => {
                const topicId = getTopicId(state.currentLevel, state.currentSyllabus, subject, topic);
                const button = document.createElement("button");
                button.type = "button";
                button.className = "btn-topic";
                const completed = isTopicCompleted(topicId, state.currentSyllabus, subject, topic);
                button.classList.toggle("completed", completed);
                button.textContent = `${topic}${completed ? " ✓" : ""}`;
                const attempt = [...state.progress.quizAttempts].reverse().find((item) => item.topicId === topicId);
                if (attempt) {
                    const note = document.createElement("span");
                    note.className = "topic-progress-note";
                    note.textContent = `Latest quiz: ${attempt.score}%`;
                    button.appendChild(note);
                }
                button.addEventListener("click", () => startTeaching(subject, topic));
                list.appendChild(button);
            });
        }
        switchView("topics-view");
    }

    function saveRecentTopic(level, syllabus, subject, topic, topicId) {
        const entry = { level, syllabus, subject, topic, topicId, openedAt: Date.now() };
        state.progress.recentTopics = [
            entry,
            ...state.progress.recentTopics.filter((item) => item.topicId !== topicId)
        ].slice(0, 8);
        recordActivity();
        persistProgress();
        renderDashboard();
    }

    function openRecentTopic(entry) {
        state.currentLevel = entry.level;
        state.currentSyllabus = entry.syllabus;
        syncSelectors();
        renderSyllabus();
        startTeaching(entry.subject, entry.topic);
    }

    function syncSelectors() {
        const level = byId("level-toggle");
        const syllabus = byId("syllabus-toggle");
        if (level) level.value = state.currentLevel;
        if (syllabus) syllabus.value = state.currentSyllabus;
    }

    function setLessonBadge(kind) {
        const content = byId("lesson-content");
        let badge = byId("lesson-material-badge");
        if (!badge) {
            badge = document.createElement("div");
            badge.id = "lesson-material-badge";
            content.before(badge);
        }
        badge.className = `material-badge${kind === "generated" ? " generated" : ""}`;
        badge.textContent = kind === "generated"
            ? "AI-generated lesson · created for this session"
            : "Prepared curriculum lesson · lessons library";
    }

    function renderLesson(subject, topic, html, kind) {
        state.lessonKind = kind;
        const title = byId("lesson-title");
        const content = byId("lesson-content");
        title.textContent = `${subject}: ${topic}`;
        setLessonBadge(kind);
        content.classList.remove("lesson-generated");
        if (kind === "curriculum") {
            content.innerHTML = html;
        } else {
            content.replaceChildren();
            const generated = document.createElement("div");
            generated.className = "lesson-generated";
            generated.textContent = html;
            content.appendChild(generated);
        }
        state.currentLessonText = kind === "curriculum"
            ? content.innerText || content.textContent
            : html;
        byId("lesson-loading").classList.add("hidden");
        byId("lesson-tools").classList.remove("hidden");
        updateCompleteButton();
    }

    function updateCompleteButton() {
        const button = byId("complete-topic-btn");
        if (!button || !state.currentTopicId) return;
        const completed = isTopicCompleted(
            state.currentTopicId, state.currentSyllabus, state.currentSubject, state.currentTopic
        );
        button.disabled = completed;
        button.textContent = completed ? "✓ Topic completed" : "Mark topic complete · +100 XP";
    }

    function ensureLessonControls() {
        if (byId("lesson-tools")) return;
        const loading = document.createElement("p");
        loading.id = "lesson-loading";
        loading.className = "hidden";
        loading.textContent = "Loading lesson…";
        byId("lesson-content").before(loading);
        const controls = document.createElement("div");
        controls.id = "lesson-tools";
        controls.className = "lesson-tools";
        controls.innerHTML = '<button type="button" id="complete-topic-btn" class="btn-primary">Mark topic complete · +100 XP</button>';
        byId("lesson-content").after(controls);
        byId("complete-topic-btn").addEventListener("click", markTopicCompleted);

        const toolbar = byId("lesson-header");
        if (toolbar) {
            const listen = byId("speak-btn");
            if (listen) listen.addEventListener("click", speakLesson);
            const video = byId("video-btn");
            if (video) video.addEventListener("click", () => {
                const query = `${state.currentLevel} ${state.currentSubject} ${state.currentTopic} lesson`;
                window.open(`https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`, "_blank", "noopener");
            });
            const quiz = byId("quiz-btn");
            if (quiz) quiz.addEventListener("click", takeQuiz);
        }
        const back = byId("back-to-topics");
        if (back) back.addEventListener("click", () => {
            if (state.currentSubject) showTopics(state.currentSubject);
            else switchView("syllabus-view");
        });
    }

    async function callTutor(prompt) {
        const response = await fetch("/api/llm?provider=gemini", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
        });
        if (!response.ok) throw new Error(`Tutor service returned ${response.status}`);
        const data = await response.json();
        const text = data?.candidates?.[0]?.content?.parts?.map((part) => part.text || "").join("\n");
        if (!text) throw new Error("Tutor service returned no lesson text.");
        return text;
    }

    async function generateLesson(subject, topic) {
        const curriculumName = state.syllabuses[state.currentLevel]?.[state.currentSyllabus]?.name || "the curriculum";
        return callTutor(`Teach a clear, detailed lesson on "${topic}" in "${subject}" for ${state.currentLevel.toUpperCase()} using ${curriculumName}. Include key ideas, a Nigerian-context example, and 3 practice questions. Use plain text with headings.`);
    }

    async function startTeaching(subject, topic) {
        ensureLessonControls();
        state.currentSubject = subject;
        state.currentTopic = topic;
        state.currentTopicId = getTopicId(state.currentLevel, state.currentSyllabus, subject, topic);
        const requestId = ++state.lessonRequest;
        const content = byId("lesson-content");
        byId("lesson-title").textContent = `${subject}: ${topic}`;
        content.textContent = "Loading lesson…";
        byId("lesson-loading").classList.remove("hidden");
        byId("lesson-tools").classList.add("hidden");
        byId("quiz-container").classList.add("hidden");
        switchView("lesson-view");

        const level = state.currentLevel;
        const syllabus = state.currentSyllabus;
        const topicId = state.currentTopicId;
        saveRecentTopic(level, syllabus, subject, topic, topicId);
        try {
            const response = await fetch(`lessons/${topicId}.html`);
            if (response.ok) {
                const html = await response.text();
                if (requestId !== state.lessonRequest) return;
                state.currentLessonText = html;
                renderLesson(subject, topic, html, "curriculum");
                return;
            }
            if (response.status !== 404) throw new Error(`Lesson file returned ${response.status}`);
        } catch (error) {
            if (requestId !== state.lessonRequest) return;
            console.info(`No prepared lesson for ${topicId}; trying generated lesson.`, error);
        }

        try {
            const generated = await generateLesson(subject, topic);
            if (requestId !== state.lessonRequest) return;
            renderLesson(subject, topic, generated, "generated");
        } catch (error) {
            if (requestId !== state.lessonRequest) return;
            byId("lesson-loading").classList.add("hidden");
            content.textContent = "This prepared lesson is not available, and a generated lesson could not be loaded. Your quiz is still available if the quiz data has loaded.";
            console.warn("Could not load a lesson.", error);
        }
    }

    function markTopicCompleted() {
        const topicId = state.currentTopicId;
        if (!topicId || isTopicCompleted(topicId, state.currentSyllabus, state.currentSubject, state.currentTopic)) return;
        state.progress.completedTopics.push(topicId);
        state.progress.xp += XP_PER_TOPIC;
        recordActivity();
        persistProgress();
        updateCompleteButton();
        renderDashboard();
    }

    function normalizeQuestions(questions) {
        if (!Array.isArray(questions)) return [];
        return questions.map((question) => ({
            question: String(question.question || question.q || ""),
            options: Array.isArray(question.options) ? question.options : (Array.isArray(question.o) ? question.o : []),
            answerIndex: Number.isInteger(question.answerIndex) ? question.answerIndex : Number(question.a)
        })).filter((question) => question.question && question.options.length >= 2 &&
            question.answerIndex >= 0 && question.answerIndex < question.options.length);
    }

    function parseGeneratedQuestions(text) {
        const cleaned = text.replace(/```(?:json)?/gi, "").trim();
        const first = cleaned.indexOf("[");
        const last = cleaned.lastIndexOf("]");
        if (first < 0 || last < first) throw new Error("Generated quiz was not a JSON array.");
        return normalizeQuestions(JSON.parse(cleaned.slice(first, last + 1)));
    }

    async function takeQuiz() {
        if (!state.currentTopicId) return;
        const requestId = ++state.quizRequest;
        const box = byId("quiz-container");
        box.replaceChildren();
        box.classList.remove("hidden");
        box.textContent = "Loading topic quiz…";
        let questions = normalizeQuestions(state.quizzes[state.currentTopicId]);
        let kind = "prepared";
        if (!questions.length) {
            kind = "generated";
            try {
                const text = await callTutor(`Create a 3-question multiple-choice quiz about "${state.currentTopic}" in "${state.currentSubject}" for ${state.currentLevel.toUpperCase()} students. Return only a JSON array of objects with "question", "options" (four strings), and "answerIndex" (zero-based integer).`);
                questions = parseGeneratedQuestions(text);
            } catch (error) {
                if (requestId !== state.quizRequest) return;
                box.textContent = "A prepared quiz is not available and a generated quiz could not be loaded.";
                console.warn("Could not load a quiz.", error);
                return;
            }
        }
        if (requestId !== state.quizRequest) return;
        if (!questions.length) {
            box.textContent = "No valid questions are available for this topic.";
            return;
        }
        renderQuiz(questions, kind);
    }

    function renderQuiz(questions, kind) {
        const box = byId("quiz-container");
        box.replaceChildren();
        const heading = document.createElement("h3");
        heading.textContent = "Topic quiz";
        box.appendChild(heading);
        const badge = document.createElement("p");
        badge.className = `material-badge${kind === "generated" ? " generated" : ""}`;
        badge.textContent = kind === "generated"
            ? "AI-generated quiz · created for this session"
            : "Prepared quiz · quizzes library";
        box.appendChild(badge);

        const form = document.createElement("form");
        form.id = "topic-quiz-form";
        questions.forEach((question, questionIndex) => {
            const section = document.createElement("fieldset");
            section.className = "quiz-question";
            const legend = document.createElement("legend");
            legend.textContent = `${questionIndex + 1}. ${question.question}`;
            section.appendChild(legend);
            question.options.forEach((option, optionIndex) => {
                const label = document.createElement("label");
                label.className = "quiz-choice";
                const input = document.createElement("input");
                input.type = "radio";
                input.name = `question-${questionIndex}`;
                input.value = String(optionIndex);
                input.required = true;
                const text = document.createElement("span");
                text.textContent = String(option);
                label.append(input, text);
                section.appendChild(label);
            });
            form.appendChild(section);
        });
        const submit = document.createElement("button");
        submit.type = "submit";
        submit.className = "btn-primary";
        submit.textContent = "Submit quiz";
        form.appendChild(submit);
        const feedback = document.createElement("div");
        feedback.id = "quiz-feedback";
        feedback.setAttribute("aria-live", "polite");
        form.appendChild(feedback);
        form.addEventListener("submit", (event) => {
            event.preventDefault();
            const answers = questions.map((_, index) =>
                form.querySelector(`input[name="question-${index}"]:checked`));
            if (answers.some((answer) => !answer)) {
                feedback.textContent = "Please answer every question before submitting.";
                feedback.className = "quiz-feedback";
                return;
            }
            const correct = answers.reduce((count, answer, index) =>
                count + (Number(answer.value) === questions[index].answerIndex ? 1 : 0), 0);
            const score = Math.round(correct / questions.length * 100);
            const earnedXP = correct * XP_PER_QUIZ_ANSWER;
            const attempt = {
                topicId: state.currentTopicId,
                level: state.currentLevel,
                syllabus: state.currentSyllabus,
                subject: state.currentSubject,
                topic: state.currentTopic,
                correct,
                total: questions.length,
                score,
                completedAt: Date.now()
            };
            state.progress.quizAttempts.push(attempt);
            if (state.progress.quizAttempts.length > 200) state.progress.quizAttempts.shift();
            state.progress.xp += earnedXP;
            recordActivity();
            persistProgress();
            submit.disabled = true;
            form.querySelectorAll("input").forEach((input) => { input.disabled = true; });
            feedback.textContent = `You scored ${correct}/${questions.length} (${score}%). +${earnedXP} XP`;
            feedback.className = "quiz-feedback";
            renderDashboard();
            renderSyllabusTopicState();
        });
        box.appendChild(form);
    }

    function renderSyllabusTopicState() {
        if (byId("topics-view") && !byId("topics-view").classList.contains("hidden") && state.currentSubject) {
            showTopics(state.currentSubject);
        } else {
            renderDashboard();
        }
    }

    function speakLesson() {
        if (!("speechSynthesis" in window) || !state.currentLessonText) return;
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(state.currentLessonText);
        utterance.lang = "en-NG";
        window.speechSynthesis.speak(utterance);
    }

    function applyTheme(theme) {
        document.body.classList.toggle("theme-dark", theme === "dark");
        document.body.classList.toggle("theme-light", theme === "light");
        try {
            localStorage.setItem(THEME_KEY, theme);
        } catch (_) {
            // Theme remains active for the current page.
        }
    }

    async function clearCachedLessons() {
        const status = byId("storage-info");
        if (!("caches" in window)) {
            if (status) status.textContent = "This browser does not support offline lesson caching.";
            return;
        }
        let removed = 0;
        for (const cacheName of await caches.keys()) {
            const cache = await caches.open(cacheName);
            for (const request of await cache.keys()) {
                if (new URL(request.url).pathname.includes("/lessons/")) {
                    if (await cache.delete(request)) removed++;
                }
            }
        }
        if (status) status.textContent = removed
            ? `Cleared ${removed} cached lesson file${removed === 1 ? "" : "s"}.`
            : "No cached lesson files were found.";
    }

    function resetProgress() {
        if (typeof window.confirm === "function" &&
            !window.confirm("Reset your saved XP, streak, completed topics, quiz results, and recent lessons?")) return;
        state.progress = {
            xp: 0,
            streak: 0,
            lastActivityDate: null,
            completedTopics: [],
            quizAttempts: [],
            recentTopics: [],
            currentLevel: state.currentLevel,
            currentSyllabus: state.currentSyllabus
        };
        persistProgress();
        renderDashboard();
        updateCompleteButton();
        if (byId("storage-info")) byId("storage-info").textContent = "Student progress has been reset.";
        if (state.currentSubject && byId("topics-view") && !byId("topics-view").classList.contains("hidden")) {
            showTopics(state.currentSubject);
        }
    }

    function wireEvents() {
        document.querySelectorAll(".nav-item").forEach((button) => {
            button.addEventListener("click", () => switchView(button.dataset.view));
        });
        const level = byId("level-toggle");
        const syllabus = byId("syllabus-toggle");
        if (level) level.value = state.currentLevel;
        if (syllabus) syllabus.value = state.currentSyllabus;
        const apply = byId("apply-settings-btn");
        if (apply) apply.addEventListener("click", () => {
            state.currentLevel = level.value;
            state.currentSyllabus = syllabus.value;
            state.progress.currentLevel = state.currentLevel;
            state.progress.currentSyllabus = state.currentSyllabus;
            state.currentSubject = null;
            persistProgress();
            renderSyllabus();
            renderDashboard();
        });
        if (level) level.addEventListener("change", renderSyllabus);
        if (syllabus) syllabus.addEventListener("change", renderSyllabus);
        const back = byId("back-to-subjects");
        if (back) back.addEventListener("click", () => switchView("syllabus-view"));
        const reset = byId("reset-progress-btn");
        if (reset) reset.addEventListener("click", resetProgress);
        const clear = byId("clear-cache-btn");
        if (clear) clear.addEventListener("click", () => clearCachedLessons().catch((error) => {
            console.warn("Could not clear offline lesson cache.", error);
            if (byId("storage-info")) byId("storage-info").textContent = "Unable to clear cached lessons.";
        }));
        const theme = byId("theme-select");
        if (theme) {
            try {
                theme.value = localStorage.getItem(THEME_KEY) || "auto";
            } catch (_) {
                theme.value = "auto";
            }
            theme.addEventListener("change", () => {
                const selected = theme.value === "auto"
                    ? (window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light")
                    : theme.value;
                applyTheme(selected);
            });
            if (theme.value === "auto") {
                applyTheme(window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light");
            } else {
                applyTheme(theme.value);
            }
        }
        const proButton = byId("paystack-trigger");
        if (proButton) proButton.addEventListener("click", () => {
            const status = byId("payment-status");
            if (status) status.textContent = "Subscription checkout is not configured in this student dashboard.";
        });
    }

    async function loadCurriculum() {
        const [syllabusResult, quizResult] = await Promise.allSettled([
            fetch("syllabuses.json").then((response) => {
                if (!response.ok) throw new Error(`Syllabus data returned ${response.status}`);
                return response.json();
            }),
            fetch("quizzes.json").then((response) => {
                if (!response.ok) throw new Error(`Quiz data returned ${response.status}`);
                return response.json();
            })
        ]);
        if (syllabusResult.status === "fulfilled") state.syllabuses = syllabusResult.value;
        else console.warn("Could not load curriculum data.", syllabusResult.reason);
        if (quizResult.status === "fulfilled") state.quizzes = quizResult.value;
        else console.warn("Could not load prepared quizzes.", quizResult.reason);
        if (!state.syllabuses[state.currentLevel]?.[state.currentSyllabus]) {
            state.currentLevel = "jss1";
            state.currentSyllabus = "nerdc";
        }
        syncSelectors();
        renderSyllabus();
        renderDashboard();
    }

    async function init() {
        if (state.progress) return;
        addStyles();
        state.progress = safeReadProgress();
        state.currentLevel = state.progress.currentLevel;
        state.currentSyllabus = state.progress.currentSyllabus;
        ensureLessonControls();
        wireEvents();
        renderDashboard();
        await loadCurriculum();
    }

    window.DomisLink = {
        init,
        state,
        getTopicId,
        switchView,
        renderSyllabus,
        showTopics,
        startTeaching,
        takeQuiz,
        markTopicCompleted,
        resetProgress,
        renderDashboard
    };
    window.switchView = switchView;
    window.renderSyllabus = renderSyllabus;
    window.showTopics = showTopics;
    window.startTeaching = startTeaching;

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init, { once: true });
    } else {
        init();
    }
})();
