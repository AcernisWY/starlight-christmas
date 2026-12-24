// Local files in, portable JSON out. No network requests or live object URLs escape this module.
(() => {
  "use strict";
  const MAX_BYTES = 30 * 1024 * 1024;
  const MAX_PIXELS = 64000000;
  const PHOTO_LIMIT = 2200;
  const THUMB_LIMIT = 480;
  const photoError = "图片无法解码，请尝试导出为 JPG 或 PNG 后重新选择。";
  const movieError = "视频无法解码，请尝试使用 H.264 编码的 MP4 文件。";

  // Check bytes, not just extensions. Exclude documents such as SVG and HTML.
  async function identify(file) {
    if (!(file instanceof Blob) || !file.size) throw new Error("文件为空，请重新选择。");
    if (file.size > MAX_BYTES) throw new Error("单个文件不能超过 30 MB，请先压缩。");
    const head = new Uint8Array(await file.slice(0, 80).arrayBuffer());
    const tag = (offset, length = 4) => String.fromCharCode(...head.subarray(offset, offset + length));
    if (tag(0, 3) === "\xff\xd8\xff") return "image/jpeg";
    if (tag(0, 8) === "\x89PNG\r\n\x1a\n") return "image/png";
    if (tag(0, 6) === "GIF87a" || tag(0, 6) === "GIF89a") return "image/gif";
    if (tag(0) === "RIFF" && tag(8) === "WEBP") return "image/webp";
    if (tag(0) === "\x1a\x45\xdf\xa3" && tag(4, 76).includes("webm")) return "video/webm";
    if (tag(4) === "ftyp") {
      const major = tag(8);
      if (/^avi[fs]$/.test(major) || tag(16, 64).includes("avif")) return "image/avif";
      if (/^(isom|iso\d|mp4[12]|avc1|M4V |dash|MSNV|cmf[cs]|mp71)$/i.test(major) ||
          /(?:isom|mp4[12])/.test(tag(16, 64))) return "video/mp4";
    }
    throw new Error("请选择 JPG、PNG、WebP、AVIF、GIF 图片或 MP4、WebM 视频。");
  }

  function asDataURL(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reader.onabort = () => reject(new Error("文件读取失败，请重新选择。"));
      reader.readAsDataURL(blob);
    });
  }

  function canvasBlob(canvas, type, quality) {
    return new Promise((resolve, reject) => {
      canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("图片转换失败，请先缩小图片。")), type, quality);
    });
  }

  // Drawing pixels strips the original photo metadata. Unsupported WebP encoders
  // return PNG, in which case use a paper-coloured matte under transparent pixels.
  async function render(source, w, h, edge, turn = false) {
    const scale = Math.min(1, edge / Math.max(w, h));
    const width = Math.max(1, Math.round(w * scale));
    const height = Math.max(1, Math.round(h * scale));
    const canvas = document.createElement("canvas");
    canvas.width = turn ? height : width;
    canvas.height = turn ? width : height;
    try {
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("当前浏览器无法处理图片，请换用新版浏览器。");
      ctx.imageSmoothingQuality = "high";
      if (turn) ctx.setTransform(0, 1, -1, 0, height, 0);
      ctx.drawImage(source, 0, 0, width, height);
      const quality = edge === THUMB_LIMIT ? 0.87 : 0.92;
      let blob = await canvasBlob(canvas, "image/webp", quality).catch(() => null);
      if (blob?.type !== "image/webp") {
        ctx.globalCompositeOperation = "destination-over";
        ctx.fillStyle = "#faf8f1";
        ctx.fillRect(0, 0, width, height);
        blob = await canvasBlob(canvas, "image/jpeg", quality);
      }
      return { w: canvas.width, h: canvas.height, data: await asDataURL(blob) };
    } finally {
      canvas.width = canvas.height = 0;
    }
  }

  function waitFor(el, events, begin, message, ready = () => true) {
    return new Promise((resolve, reject) => {
      function done(error) {
        clearTimeout(timer);
        for (const event of events) el.removeEventListener(event, check);
        el.removeEventListener("error", failed);
        if (error) reject(error);
        else resolve();
      }
      const check = () => { if (ready()) done(); };
      const failed = () => done(new Error(message));
      const timer = setTimeout(() => done(new Error("素材加载超时，请换用较小的文件。")), 18000);
      for (const event of events) el.addEventListener(event, check);
      el.addEventListener("error", failed);
      try { begin(); } catch { failed(); }
    });
  }

  async function readPhoto(url, turn = false) {
    // The browser applies EXIF orientation to both intrinsic size and drawImage.
    // A detached image drawn into canvas uses the initial frame of an animation.
    const img = new Image();
    try {
      await waitFor(img, ["load"], () => { img.src = url; }, photoError);
      const w = img.naturalWidth, h = img.naturalHeight;
      if (!w || !h) throw new Error(photoError);
      if (w * h > MAX_PIXELS) throw new Error("图片超过 6400 万像素，请缩小后再导入。");
      const full = await render(img, w, h, PHOTO_LIMIT, turn);
      const thumb = await render(img, w, h, THUMB_LIMIT, turn);
      return { w: full.w, h: full.h, small: thumb.data, large: full.data };
    } finally {
      img.removeAttribute("src");
    }
  }

  // Skip a blank opening slate or fade, without decoding the whole clip.
  async function findPoster(video, duration) {
    const probe = document.createElement("canvas");
    probe.width = probe.height = 16;
    const ctx = probe.getContext("2d", { willReadFrequently: true });
    try {
      for (const t of [Math.min(duration * 0.15, 1.3), duration * 0.4, duration * 0.7]) {
        await waitFor(video, ["seeked", "loadeddata", "canplay"], () => {
          video.currentTime = t;
        }, movieError, () => !video.seeking && video.readyState >= 2);
        if (!ctx || duration < 0.2) break;
        ctx.drawImage(video, 0, 0, 16, 16);
        const pixels = ctx.getImageData(0, 0, 16, 16).data;
        let bright = 0, dark = 0;
        for (let i = 0; i < pixels.length; i += 4) {
          const value = (pixels[i] + 2 * pixels[i + 1] + pixels[i + 2]) / 4;
          if (value > 22) bright++;
          if (value < 235) dark++;
        }
        if (bright >= 8 && dark >= 8) break;
      }
    } finally {
      probe.width = probe.height = 0;
    }
  }

  async function readMovie(url, blob) {
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    try {
      await waitFor(video, ["loadedmetadata"], () => { video.src = url; }, movieError);
      const w = video.videoWidth, h = video.videoHeight;
      if (!w || !h) throw new Error(movieError);
      // MediaRecorder WebM files can omit duration. Seeking beyond the end
      // lets the browser resolve the true final timestamp for local files.
      if (!Number.isFinite(video.duration)) {
        await waitFor(video, ["seeked", "durationchange"], () => { video.currentTime = 1e9; },
          movieError, () => Number.isFinite(video.duration));
      }
      const duration = video.duration;
      if (!(duration > 0)) throw new Error(movieError);
      await findPoster(video, duration);
      const thumb = await render(video, w, h, THUMB_LIMIT);
      return { w, h, small: thumb.data, large: await asDataURL(blob), duration };
    } finally {
      video.pause();
      video.removeAttribute("src");
      video.load();
    }
  }

  async function read(file) {
    let url;
    try {
      const mime = await identify(file);
      const local = file.slice(0, file.size, mime);
      url = URL.createObjectURL(local);
      return await (mime.startsWith("video/") ? readMovie(url, local) : readPhoto(url));
    } catch (error) {
      if (error instanceof DOMException) throw new Error("素材读取失败，请检查文件并重新选择。");
      throw error;
    } finally {
      if (url) URL.revokeObjectURL(url);
    }
  }

  async function rotate(item) {
    if (item?.duration) throw new Error("仅照片支持旋转。");
    if (typeof item?.large !== "string" || item.large.length > MAX_BYTES * 4 / 3 + 64 ||
        !/^data:image\/(?:jpeg|png|webp|avif|gif);base64,/i.test(item.large)) {
      throw new Error("请先导入本地照片再旋转。");
    }
    return readPhoto(item.large, true);
  }

  window.StarMedia = { read, rotate };
})();
