/** DB 없는 공개 데모의 상태 전이·저장값·파일 경계를 검증한다. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");
const ts = require("typescript");
const root = path.resolve(__dirname, "..");
const cache = new Map();

function load(file) {
  if (cache.has(file)) return cache.get(file);
  const filename = path.join(root, file);
  const compiled = new Module(filename, module);
  compiled.filename = filename;
  compiled.paths = Module._nodeModulePaths(path.dirname(filename));
  const original = compiled.require.bind(compiled);
  compiled.require = spec => spec === "../driverStatus" ? load("lib/driverStatus.ts") : original(spec);
  compiled._compile(ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText, filename);
  cache.set(file, compiled.exports);
  return compiled.exports;
}

const { createDemoState, demoReducer, getDemoSchedule, parseDemoState } = load("lib/demo/model.ts");
const date = "2026-12-09";
const tomorrow = "2026-12-10";

test("seed uses fictitious profiles and unique route IDs", () => {
  const state = createDemoState(date);
  assert.equal(state.drivers.length, 6);
  assert.ok(state.drivers.every(driver => /^100[1-6]$/.test(driver.vehicle)));
  assert.equal(new Set(state.assignments.map(item => item.id)).size, state.assignments.length);
});

test("bulk dispatch is idempotent and only creates fixed routes", () => {
  const before = createDemoState(date);
  const after = demoReducer(before, { type: "dispatch", date: tomorrow });
  assert.equal(after.assignments.length - before.assignments.length, 16);
  assert.equal(demoReducer(after, { type: "dispatch", date: tomorrow }), after);
  assert.equal(getDemoSchedule(after, "driver-5", tomorrow).length, 0);
  assert.equal(demoReducer(before, { type: "dispatch", date: "2026-12-08" }), before);
});

test("invalid odometers and passenger counts are rejected", () => {
  const state = createDemoState(date);
  const id = getDemoSchedule(state, "driver-1")[2].id;
  for (const log of [{ startKm: -1 }, { startKm: NaN }, { startKm: 100, endKm: 99 },
    { startKm: 100, passengerCount: 51 }, { startKm: 100, passengerCount: 1.5 }]) {
    assert.equal(demoReducer(state, { type: "log", id, log }), state);
  }
});

test("idle, completed, unknown and future log writes are rejected", () => {
  const state = demoReducer(createDemoState(date), { type: "dispatch", date: tomorrow });
  for (const id of ["missing", getDemoSchedule(state, "driver-3")[0].id,
    getDemoSchedule(state, "driver-4")[0].id, getDemoSchedule(state, "driver-1", tomorrow)[0].id]) {
    assert.equal(demoReducer(state, { type: "log", id, log: { startKm: 100 } }), state);
  }
});

test("zero passengers complete a record and resume afternoon driving", () => {
  let state = createDemoState(date);
  const id = getDemoSchedule(state, "driver-1")[2].id;
  state = demoReducer(state, { type: "log", id, log: { startKm: 24044 } });
  assert.equal(state.drivers[0].status, "driving");
  assert.equal(state.assignments.find(item => item.id === id).status, "운행중");
  state = demoReducer(state, { type: "log", id, log: { startKm: 24044, endKm: 24066, passengerCount: 0 } });
  assert.equal(state.assignments.find(item => item.id === id).status, "완료");
});

test("completion requires complete logs and a valid garage odometer", () => {
  let state = createDemoState(date);
  assert.equal(demoReducer(state, { type: "complete", driverId: "driver-1", km: 25000 }), state);
  for (const item of getDemoSchedule(state, "driver-1").slice(2)) {
    state = demoReducer(state, { type: "log", id: item.id, log: { startKm: 24044, endKm: 24066, passengerCount: 20 } });
  }
  assert.equal(demoReducer(state, { type: "complete", driverId: "driver-1", km: 24000 }), state);
  assert.equal(demoReducer(state, { type: "complete", driverId: "driver-1", km: 24100 }).drivers[0].status, "completed");
});

test("only an idle assigned driver can start", () => {
  const state = createDemoState(date);
  assert.equal(demoReducer(state, { type: "start", driverId: "driver-6", km: 100 }), state);
  assert.equal(demoReducer(state, { type: "start", driverId: "driver-4", km: 100 }).drivers[3].status, "driving");
});

test("stored data expires, rejects corruption and restores fictitious identity", () => {
  const state = createDemoState(date);
  assert.deepEqual(JSON.parse(JSON.stringify(parseDemoState(JSON.stringify(state), date))), state);
  assert.equal(parseDemoState(JSON.stringify(state), tomorrow), null);
  assert.equal(parseDemoState("invalid-json", date), null);
  state.drivers[0].name = "Changed identity";
  assert.equal(parseDemoState(JSON.stringify(state), date).drivers[0].name, "김민수");
  state.assignments[0].route = "Unknown route";
  assert.equal(parseDemoState(JSON.stringify(state), date), null);
});

test("public source has no operational backend, environment files or SDKs", () => {
  const pkg = require("../package.json");
  for (const dependency of ["@supabase/supabase-js", "@google/generative-ai", "web-push", "dotenv", "xlsx"]) {
    assert.equal(pkg.dependencies[dependency], undefined);
  }
  for (const folder of ["app/api", "lib/supabase", "supabase"]) assert.equal(fs.existsSync(path.join(root, folder)), false);
  assert.equal(fs.readdirSync(root).some(file => file.startsWith(".env")), false);
  assert.equal(require("../next.config.js").output, "export");
});
