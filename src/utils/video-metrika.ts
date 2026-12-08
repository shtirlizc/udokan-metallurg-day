import { reachGoal } from "./metrika";

export function trackVideo(video: HTMLVideoElement, id: string, title: string) {
  let started = false;
  let active = false;
  let lastTime: number | undefined;
  let ranges: [number, number][] = [];
  const sent = new Set<number>();
  const parameters = { video_id: id, video_title: title };

  const recordProgress = () => {
    const time = video.currentTime;
    if (active && !video.seeking && lastTime !== undefined && time > lastTime) {
      // Merge watched intervals so rewinding cannot inflate completion, and
      // seeking over a section does not count it as watched.
      const sorted = [...ranges, [lastTime, time] as [number, number]].sort(
        (a, b) => a[0] - b[0],
      );
      ranges = [];
      for (const range of sorted) {
        const previous = ranges.at(-1);
        if (previous && range[0] <= previous[1]) {
          previous[1] = Math.max(previous[1], range[1]);
        } else {
          ranges.push([...range]);
        }
      }
    }
    lastTime = active && !video.seeking ? time : undefined;
    if (!started || !Number.isFinite(video.duration) || video.duration <= 0)
      return 0;
    const watched = ranges.reduce((sum, [from, to]) => sum + to - from, 0);
    const percent = Math.min(100, (watched / video.duration) * 100);
    for (const milestone of [25, 50, 75]) {
      if (percent >= milestone && !sent.has(milestone)) {
        sent.add(milestone);
        reachGoal(`video_progress_${milestone}`, parameters);
      }
    }
    return percent;
  };

  video.addEventListener("playing", () => {
    active = true;
    lastTime = video.currentTime;
    if (!started) {
      started = true;
      reachGoal("video_start", parameters);
      reachGoal(`video_start_${id}`, parameters);
    }
  });
  video.addEventListener("timeupdate", recordProgress);
  video.addEventListener("seeking", () => {
    lastTime = undefined;
  });
  video.addEventListener("seeked", () => {
    lastTime = active && !video.paused ? video.currentTime : undefined;
  });
  video.addEventListener("pause", () => {
    recordProgress();
    active = false;
    lastTime = undefined;
  });
  video.addEventListener("ended", () => {
    const percent = recordProgress();
    if (percent >= 95 && !sent.has(100)) {
      sent.add(100);
      reachGoal("video_complete", parameters);
      reachGoal(`video_complete_${id}`, parameters);
    }
    active = false;
    lastTime = undefined;
  });

  // A new dialog session or replay counts as a new viewing; resuming does not.
  return () => {
    started = false;
    active = false;
    lastTime = undefined;
    ranges = [];
    sent.clear();
  };
}
