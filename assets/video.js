const resumeKey = "portfolio:art-resume";
const featured = document.querySelector("#featured-art");
const playlist = [...document.querySelectorAll("video[data-activity-video]")];
const videos = [...document.querySelectorAll("video[data-viewport-video]")];
const visibleVideos = new Set();
let currentVideo = null;
let playedChapter = "";

function playVideo(video) {
  currentVideo = video;
  video.muted = true;
  video.play().catch(() => {
    // If autoplay is blocked, the user can still use the native controls.
  });
}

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
  video.controls = false;
  video.tabIndex = 0;

  const hideControls = () => {
    if (!video.matches(":hover, :focus-visible, :fullscreen") && !video.webkitDisplayingFullscreen) {
      video.controls = false;
    }
  };

  video.addEventListener("pointerenter", (event) => {
    if (event.pointerType === "mouse") video.controls = true;
  });
  video.addEventListener("pointerleave", hideControls);
  video.addEventListener("click", () => { video.controls = true; });
  video.addEventListener("focus", () => {
    if (video.matches(":focus-visible")) video.controls = true;
  });
  video.addEventListener("blur", hideControls);
  video.addEventListener("fullscreenchange", hideControls);
  video.addEventListener("play", () => {
    currentVideo = video;
    videos.forEach((other) => {
      if (other !== video && !other.paused) other.pause();
    });
  });
});

if ("IntersectionObserver" in window) {
  let previousScroll = window.scrollY;

  const observer = new IntersectionObserver((entries) => {
    const scrollDelta = window.scrollY - previousScroll;
    previousScroll = window.scrollY;
    const currentIndex = videos.indexOf(currentVideo);
    const entered = new Set();
    for (const entry of entries) {
      const video = entry.target;
      if (entry.isIntersecting && entry.intersectionRect.height > 0) {
        const approaching = currentIndex >= 0
          && entry.intersectionRatio >= .2
          && Math.sign(videos.indexOf(video) - currentIndex) * Math.sign(scrollDelta) > 0;
        if (!visibleVideos.has(video) || approaching) entered.add(video);
        visibleVideos.add(video);
      } else {
        visibleVideos.delete(video);
        video.pause();
      }
    }

    const chapter = window.location.hash;
    if (chapter.startsWith("#video-") && chapter !== playedChapter) {
      const destination = document.getElementById(chapter.slice(1))?.querySelector("video");
      if (visibleVideos.has(destination)) {
        playedChapter = chapter;
        playVideo(destination);
        return;
      }
    }

    const orderedVideos = scrollDelta > 0 ? [...videos].reverse() : videos;
    const next = orderedVideos.find((video) => entered.has(video))
      ?? orderedVideos.find((video) => visibleVideos.has(video));

    if (!visibleVideos.has(currentVideo)) currentVideo = null;
    if (next && next !== currentVideo && (entered.size > 0 || !currentVideo)) playVideo(next);
  }, { threshold: [0, .001, .2] });

  // Buffer the start before the video itself reaches the viewport.
  const preloadObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.preload = "auto";
        preloadObserver.unobserve(entry.target);
      }
    }
  }, { rootMargin: "450px 0px" });

  videos.forEach((video) => {
    video.autoplay = false;
    observer.observe(video);
    preloadObserver.observe(video);
  });
}

document.querySelectorAll(".next-video").forEach((link) => {
  const next = document.getElementById(link.hash.slice(1)).querySelector("video");
  link.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    playedChapter = "";
    if (visibleVideos.has(next)) playVideo(next);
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
      if (visibleVideos.has(next)) playVideo(next);
    }
  });
});
