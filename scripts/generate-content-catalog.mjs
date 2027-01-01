import { readFile, readdir, writeFile } from "node:fs/promises";

const clean = (value) => String(value || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
const keyFor = (level, curriculum, subject, topic) => [level, curriculum, subject, topic].map(clean).join("_");
const parseJson = async (file) => JSON.parse((await readFile(file, "utf8")).replace(/^\uFEFF/, ""));
const syllabus = await parseJson("syllabuses.json");
const quizzes = await parseJson("quizzes.json");
const videos = await parseJson("videos.json");
let lessonFiles = [];
try { lessonFiles = (await readdir("lessons")).filter((file) => file.endsWith(".html")); } catch { lessonFiles = []; }
const lessonSet = new Set(lessonFiles.map((file) => file.replace(/\.html$/i, "").toLowerCase()));
const entries = [];
const coverage = { syllabusTopics: 0, lessons: 0, quizzes: 0, videos: 0, missingLessons: [], missingQuizzes: [], missingVideos: [] };

for (const [level, curricula] of Object.entries(syllabus)) {
  for (const [curriculum, data] of Object.entries(curricula || {})) {
    for (const [subject, topics] of Object.entries(data.subjects || {})) {
      for (const topic of topics || []) {
        const key = keyFor(level, curriculum, subject, topic);
        const lessonPath = `/lessons/${key}.html`;
        const lessonAvailable = lessonSet.has(key);
        const quizAvailable = Object.prototype.hasOwnProperty.call(quizzes, key);
        const videoUrl = videos[key] || null;
        entries.push({
          id: key, level, curriculum, subject, topic,
          lesson: { path: lessonPath, available: lessonAvailable },
          quiz: { available: quizAvailable, questionCount: quizAvailable && Array.isArray(quizzes[key]) ? quizzes[key].length : 0 },
          video: { available: Boolean(videoUrl), url: videoUrl }
        });
        coverage.syllabusTopics++;
        if (lessonAvailable) coverage.lessons++; else coverage.missingLessons.push(key);
        if (quizAvailable) coverage.quizzes++; else coverage.missingQuizzes.push(key);
        if (videoUrl) coverage.videos++; else coverage.missingVideos.push(key);
      }
    }
  }
}
const catalog = { generatedAt: new Date().toISOString(), entries, coverage };
await writeFile("content-catalog.json", JSON.stringify(catalog, null, 2) + "\n");
const report = [
  "# Content coverage report", "",
  `Generated: ${catalog.generatedAt}`,
  `Syllabus topics: ${coverage.syllabusTopics}`,
  `Approved local lessons: ${coverage.lessons}`,
  `Quiz bindings: ${coverage.quizzes}`,
  `Video bindings: ${coverage.videos}`, "",
  `Missing lessons: ${coverage.missingLessons.length}`,
  `Missing quizzes: ${coverage.missingQuizzes.length}`,
  `Missing videos: ${coverage.missingVideos.length}`, "",
  "Entries are derived from repository assets; no curriculum or metadata was invented."
].join("\n") + "\n";
await writeFile("content-coverage-report.md", report);
console.log(report);
