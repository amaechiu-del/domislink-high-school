const test = require("node:test");
const assert = require("node:assert/strict");
const catalog = require("../scripts/content-catalog-logic.cjs");

test("catalog binds only real quiz/video/lesson lookups", () => {
  const result = catalog.buildCatalog({
    jss1: { nerdc: { subjects: { Mathematics: ["Number Bases", "Unknown Topic"] } } }
  }, { jss1_nerdc_mathematics_number_bases: [{ question: "Q" }] }, { jss1_nerdc_mathematics_number_bases: "https://www.youtube.com/watch?v=x" }, ["jss1_nerdc_mathematics_number_bases.html"]);
  assert.equal(result.entries[0].lesson.available, true);
  assert.equal(result.entries[0].quiz.available, true);
  assert.equal(result.entries[0].video.available, true);
  assert.equal(result.entries[1].lesson.available, false);
  assert.equal(result.entries[1].quiz.available, false);
  assert.equal(result.coverage.missingLessons.length, 1);
});
