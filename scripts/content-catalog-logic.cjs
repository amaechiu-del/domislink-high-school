const clean = (value) => String(value || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
function buildCatalog(syllabus, quizzes, videos, lessonFiles) {
  const lessonSet = new Set((lessonFiles || []).map((file) => file.replace(/\.html$/i, "").toLowerCase()));
  const entries = [], coverage = { syllabusTopics: 0, lessons: 0, quizzes: 0, videos: 0, missingLessons: [], missingQuizzes: [], missingVideos: [] };
  for (const [level, curricula] of Object.entries(syllabus || {})) for (const [curriculum, data] of Object.entries(curricula || {})) for (const [subject, topics] of Object.entries(data.subjects || {})) for (const topic of topics || []) {
    const id = [level, curriculum, subject, topic].map(clean).join("_");
    const lesson = lessonSet.has(id), quiz = Object.prototype.hasOwnProperty.call(quizzes || {}, id), video = Boolean((videos || {})[id]);
    entries.push({ id, level, curriculum, subject, topic, lesson: { path: "/lessons/" + id + ".html", available: lesson }, quiz: { available: quiz, questionCount: quiz && Array.isArray(quizzes[id]) ? quizzes[id].length : 0 }, video: { available: video, url: (videos || {})[id] || null } });
    coverage.syllabusTopics++; if (lesson) coverage.lessons++; else coverage.missingLessons.push(id); if (quiz) coverage.quizzes++; else coverage.missingQuizzes.push(id); if (video) coverage.videos++; else coverage.missingVideos.push(id);
  }
  return { entries, coverage };
}
module.exports = { buildCatalog };
