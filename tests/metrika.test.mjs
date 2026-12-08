import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import ts from "typescript";

function loadModule(path, context = {}) {
  const exports = {};
  const source = ts.transpileModule(
    readFileSync(new URL(path, import.meta.url), "utf8"),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    },
  ).outputText;
  runInNewContext(source, { exports, ...context });
  return exports;
}

class Video extends EventTarget {
  currentTime = 0;
  duration = 100;
  paused = true;
  seeking = false;
  send(name) {
    this.dispatchEvent(new Event(name));
  }
  playAt(time = this.currentTime) {
    this.currentTime = time;
    this.paused = false;
    this.send("playing");
  }
  tick(time) {
    this.currentTime = time;
    this.send("timeupdate");
  }
  pause() {
    this.paused = true;
    this.send("pause");
  }
  seek(time) {
    this.seeking = true;
    this.currentTime = time;
    this.send("seeking");
    this.send("timeupdate");
    this.seeking = false;
    this.send("seeked");
  }
  end() {
    this.tick(100);
    this.pause();
    this.send("ended");
  }
}

function videoFixture() {
  const calls = [];
  const { trackVideo } = loadModule("../src/utils/video-metrika.ts", {
    require: () => ({ reachGoal: (...args) => calls.push(args) }),
  });
  const video = new Video();
  const reset = trackVideo(video, "values", "Ценности");
  return {
    video,
    calls,
    reset,
    goals: () =>
      calls.map(([goal]) => goal).filter((goal) => !goal.endsWith("_values")),
  };
}

test("actual playback, pause/resume, milestones and completion are counted once", () => {
  const { video, calls, goals } = videoFixture();
  video.send("play"); // A play request alone is not a successful start.
  assert.deepEqual(goals(), []);
  video.playAt(0);
  video.tick(25);
  video.pause();
  video.playAt();
  video.tick(50);
  video.tick(75);
  video.end();
  video.send("ended");
  assert.deepEqual(goals(), [
    "video_start",
    "video_progress_25",
    "video_progress_50",
    "video_progress_75",
    "video_complete",
  ]);
  assert.equal(calls[0][1].video_id, "values");
  assert.equal(
    calls.filter(([goal]) => goal === "video_start_values").length,
    1,
  );
  assert.equal(
    calls.filter(([goal]) => goal === "video_complete_values").length,
    1,
  );
});

test("skipping to the end does not count skipped milestones or completion", () => {
  const { video, goals } = videoFixture();
  video.playAt(0);
  video.tick(10);
  video.seek(99);
  video.playAt();
  video.end();
  assert.deepEqual(goals(), ["video_start"]);
});

test("rewatching the same fragment does not inflate watched percentage", () => {
  const { video, goals } = videoFixture();
  video.playAt(0);
  video.tick(20);
  video.seek(0);
  video.tick(20);
  assert.deepEqual(goals(), ["video_start"]);
  video.tick(25);
  assert.deepEqual(goals(), ["video_start", "video_progress_25"]);
});

test("closing/reopening or replay resets viewing state", () => {
  const { video, reset, goals } = videoFixture();
  video.playAt(0);
  video.tick(25);
  video.pause();
  reset();
  video.seek(0);
  video.playAt();
  video.tick(25);
  assert.deepEqual(goals(), [
    "video_start",
    "video_progress_25",
    "video_start",
    "video_progress_25",
  ]);
});

test("blocked or failing counter never interrupts the site", () => {
  const window = {};
  const { reachGoal } = loadModule("../src/utils/metrika.ts", {
    window,
    location: { pathname: "/" },
  });
  assert.doesNotThrow(() => reachGoal("video_start"));
  window.ym = () => {
    throw new Error("blocked");
  };
  assert.doesNotThrow(() => reachGoal("video_start"));
});
