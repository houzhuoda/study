import { api, getToken } from "./api";
import { combineVideo } from "./videoCombiner";

let pollInterval = null;
let currentVideoId = null;
let onStatusChange = null;
let isCombining = false;

export function startGlobalPolling(videoId, callback) {
  // 如果已有轮询在跑，先停掉
  if (pollInterval) {
    clearInterval(pollInterval);
    pollInterval = null;
  }
  currentVideoId = videoId;
  onStatusChange = callback;

  pollInterval = setInterval(async () => {
    if (!currentVideoId) return;
    try {
      const data = await api(`/videos/${currentVideoId}`);
      if (!data.success) return;

      const video = data.video;
      if (onStatusChange) onStatusChange(video);

      if (video.status === "clip_ready" && !isCombining) {
        isCombining = true;
        // 停止轮询，开始合成
        clearInterval(pollInterval);
        pollInterval = null;
        await handleGlobalCombine(video);
        isCombining = false;
      } else if (video.status === "completed" || video.status === "failed") {
        clearInterval(pollInterval);
        pollInterval = null;
        currentVideoId = null;
      }
    } catch (err) {
      console.error("Poll error:", err);
    }
  }, 3000);
}

async function handleGlobalCombine(video) {
  try {
    if (onStatusChange) onStatusChange({ ...video, status: "combining", progress: 0 });

    const scriptRes = await api(`/content/scripts/${video.scriptId}`);
    if (!scriptRes.success) {
      if (onStatusChange) onStatusChange({ ...video, status: "failed" });
      return;
    }

    const { blob, url } = await combineVideo({
      clipUrl: video.clipUrl,
      ttsUrl: video.ttsUrl,
      scriptContent: scriptRes.script.content,
      duration: video.duration,
      ratio: video.ratio,
      subtitleStyle: video.subtitleStyle,
      onProgress: (progress) => {
        if (onStatusChange) onStatusChange({ ...video, status: "combining", progress });
      },
    });

    // 上传最终视频到后端
    const reader = new FileReader();
    await new Promise((resolve, reject) => {
      reader.onloadend = async () => {
        try {
          const uploadRes = await fetch(`/api/videos/${video.id}/upload`, {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` },
            body: JSON.stringify({ videoData: reader.result }),
          });
          const uploadData = await uploadRes.json();
          if (onStatusChange) {
            onStatusChange({
              ...video,
              status: "completed",
              progress: 100,
              url: uploadData.success ? uploadData.url : url,
            });
          }
          resolve();
        } catch (err) {
          if (onStatusChange) onStatusChange({ ...video, status: "completed", progress: 100, url });
          resolve();
        }
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });

    currentVideoId = null;
  } catch (err) {
    console.error("Combine failed:", err);
    if (onStatusChange) onStatusChange({ ...video, status: "failed" });
    currentVideoId = null;
  }
}

export function stopGlobalPolling() {
  if (pollInterval) {
    clearInterval(pollInterval);
    pollInterval = null;
  }
  currentVideoId = null;
  onStatusChange = null;
}

export function getPollingVideoId() {
  return currentVideoId;
}

export function setOnStatusChange(callback) {
  onStatusChange = callback;
}
