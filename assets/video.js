const resumeKey = "portfolio:art-resume";
const featured = document.querySelector("#featured-art");
const playlist = [...document.querySelectorAll("video[data-activity-video]")];
const videos = [...document.querySelectorAll("video")];

if (featured) {
  document.querySelectorAll("[data-resume-featured]").forEach((link) => {
    link.addEventListener("click", (event) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      try {
        sessionStorage.setItem(resumeKey, String(featured.currentTime));
      } catch {
        // Playback still works when storage is unavailable.
      }
    });
  });
}

const first = playlist[0];

if (first) {
  let resumeAt = 0;
  try {
    resumeAt = Number(sessionStorage.getItem(resumeKey));
    sessionStorage.removeItem(resumeKey);
  } catch {
    // Opening this page directly starts the first video from the beginning.
  }

  if (Number.isFinite(resumeAt) && resumeAt > 0) {
    const restorePosition = () => {
      if (resumeAt < first.duration) first.currentTime = resumeAt;
    };

    if (first.readyState >= HTMLMediaElement.HAVE_METADATA) {
      restorePosition();
    } else {
      first.addEventListener("loadedmetadata", restorePosition, { once: true });
    }
  }
}

videos.forEach((video) => {
  video.addEventListener("play", () => {
    videos.forEach((other) => {
      if (other !== video && !other.paused) other.pause();
    });
  });
});

playlist.slice(0, -1).forEach((video, index) => {
  video.addEventListener("ended", () => {
    const next = playlist[index + 1];
    const frame = video.getBoundingClientRect();
    const visibleHeight = Math.min(frame.bottom, window.innerHeight) - Math.max(frame.top, 0);

    if (visibleHeight >= Math.min(frame.height, window.innerHeight) * .45) {
      next.scrollIntoView({
        block: "center",
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      });
    }
    next.play().catch(() => {
      // The native play control remains available if autoplay is blocked.
    });
  });
});
