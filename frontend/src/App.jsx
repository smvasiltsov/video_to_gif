import { useId, useState } from "react";

const presetDescriptions = {
  low: "Минимальный размер GIF для быстрых превью.",
  medium: "Сбалансированный режим для большинства роликов.",
  high: "Больше деталей и плавности, но файл тяжелее."
};

function formatBytes(bytes) {
  if (!bytes) {
    return "0 B";
  }

  const units = ["B", "KB", "MB", "GB"];
  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / 1024 ** exponent;

  return `${value.toFixed(value >= 10 || exponent === 0 ? 0 : 1)} ${units[exponent]}`;
}

export default function App() {
  const inputId = useId();
  const [selectedFile, setSelectedFile] = useState(null);
  const [qualityPreset, setQualityPreset] = useState("medium");
  const [width, setWidth] = useState(480);
  const [fps, setFps] = useState(12);
  const [status, setStatus] = useState("Форма готова к отправке на backend.");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  function handleFileChange(event) {
    const file = event.target.files?.[0] ?? null;
    setSelectedFile(file);
    setResult(null);

    if (file) {
      setStatus(`Выбран файл: ${file.name}`);
      return;
    }

    setStatus("Файл не выбран.");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!selectedFile) {
      setStatus("Сначала выберите видеофайл.");
      return;
    }

    const formData = new FormData();
    formData.append("video", selectedFile);
    formData.append("qualityPreset", qualityPreset);
    formData.append("width", String(width));
    formData.append("fps", String(fps));

    setIsSubmitting(true);
    setResult(null);
    setStatus("Идет конвертация видео в GIF...");

    try {
      const response = await fetch("/api/convert", {
        method: "POST",
        body: formData
      });

      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.error || "Не удалось выполнить конвертацию.");
      }

      setResult({
        gifUrl: payload.gifUrl,
        fileName: payload.fileName,
        options: payload.options
      });
      setStatus("GIF готов. Можно просмотреть и скачать результат.");
    } catch (error) {
      setStatus(error.message || "Произошла ошибка при отправке формы.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen overflow-hidden bg-[#120f0d] text-stone-100">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(245,158,11,0.24),_transparent_34%),radial-gradient(circle_at_bottom_right,_rgba(251,191,36,0.16),_transparent_28%)]" />
      <section className="relative mx-auto grid min-h-screen max-w-7xl gap-10 px-6 py-10 lg:grid-cols-[1.05fr_0.95fr] lg:px-10">
        <div className="flex flex-col justify-between gap-8">
          <div className="space-y-6">
            <p className="text-sm uppercase tracking-[0.35em] text-amber-300">
              local gif lab
            </p>
            <div className="space-y-4">
              <h1 className="max-w-3xl text-4xl font-semibold leading-tight text-stone-50 md:text-6xl">
                Конвертируйте видео в GIF локально и управляйте качеством результата.
              </h1>
              <p className="max-w-2xl text-base leading-7 text-stone-300 md:text-lg">
                Интерфейс уже поддерживает нативную загрузку файла, выбор пресета
                качества и точную настройку ширины и FPS.
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <article className="rounded-3xl border border-white/10 bg-white/5 p-5 backdrop-blur">
              <p className="text-xs uppercase tracking-[0.28em] text-amber-300">
                Upload
              </p>
              <p className="mt-3 text-sm leading-6 text-stone-300">
                Стандартный file picker браузера без кастомных обходов.
              </p>
            </article>
            <article className="rounded-3xl border border-white/10 bg-white/5 p-5 backdrop-blur">
              <p className="text-xs uppercase tracking-[0.28em] text-amber-300">
                Quality
              </p>
              <p className="mt-3 text-sm leading-6 text-stone-300">
                Пресеты качества плюс отдельные настройки ширины и частоты кадров.
              </p>
            </article>
            <article className="rounded-3xl border border-white/10 bg-white/5 p-5 backdrop-blur">
              <p className="text-xs uppercase tracking-[0.28em] text-amber-300">
                Result
              </p>
              <p className="mt-3 text-sm leading-6 text-stone-300">
                Место под статус обработки, предпросмотр GIF и кнопку скачивания.
              </p>
            </article>
          </div>
        </div>

        <div className="rounded-[2rem] border border-white/10 bg-stone-950/80 p-5 shadow-2xl shadow-amber-950/20 backdrop-blur md:p-7">
          <form className="space-y-6" onSubmit={handleSubmit}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm uppercase tracking-[0.3em] text-amber-300">
                  converter
                </p>
                <h2 className="mt-3 text-2xl font-semibold text-stone-50">
                  Настройка GIF
                </h2>
              </div>
              <div className="rounded-full border border-amber-400/20 bg-amber-300/10 px-3 py-1 text-xs text-amber-200">
                MVP
              </div>
            </div>

            <div className="rounded-3xl border border-dashed border-white/15 bg-white/[0.03] p-4">
              <label className="block text-sm font-medium text-stone-200" htmlFor={inputId}>
                Видео
              </label>
              <p className="mt-2 text-sm text-stone-400">
                Поддерживаются MP4, MOV, MKV, WebM и AVI.
              </p>
              <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center">
                <input
                  accept="video/mp4,video/quicktime,video/x-matroska,video/webm,video/x-msvideo"
                  className="sr-only"
                  id={inputId}
                  onChange={handleFileChange}
                  type="file"
                />
                <label
                  className="inline-flex cursor-pointer items-center justify-center rounded-full bg-amber-300 px-5 py-3 text-sm font-semibold text-stone-950 transition hover:bg-amber-200"
                  htmlFor={inputId}
                >
                  Загрузить видео
                </label>
                <div className="text-sm text-stone-300">
                  {selectedFile ? selectedFile.name : "Файл еще не выбран"}
                </div>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <label className="space-y-3 rounded-3xl border border-white/10 bg-white/[0.03] p-4">
                <span className="block text-sm font-medium text-stone-200">
                  Preset качества
                </span>
                <select
                  className="w-full rounded-2xl border border-white/10 bg-stone-900 px-4 py-3 text-stone-100 outline-none transition focus:border-amber-300"
                  onChange={(event) => setQualityPreset(event.target.value)}
                  value={qualityPreset}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
                <span className="block text-sm leading-6 text-stone-400">
                  {presetDescriptions[qualityPreset]}
                </span>
              </label>

              <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-4">
                <div className="flex items-center justify-between text-sm text-stone-200">
                  <span>Ширина GIF</span>
                  <span className="rounded-full bg-white/5 px-3 py-1 text-amber-200">
                    {width}px
                  </span>
                </div>
                <input
                  className="mt-4 w-full accent-amber-300"
                  max="1280"
                  min="120"
                  onChange={(event) => setWidth(Number(event.target.value))}
                  step="10"
                  type="range"
                  value={width}
                />
                <p className="mt-3 text-sm leading-6 text-stone-400">
                  Меньшая ширина уменьшает размер итогового GIF и ускоряет конвертацию.
                </p>
              </div>
            </div>

            <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-4">
              <div className="flex items-center justify-between text-sm text-stone-200">
                <span>FPS</span>
                <span className="rounded-full bg-white/5 px-3 py-1 text-amber-200">
                  {fps}
                </span>
              </div>
              <input
                className="mt-4 w-full accent-amber-300"
                max="20"
                min="5"
                onChange={(event) => setFps(Number(event.target.value))}
                type="range"
                value={fps}
              />
              <p className="mt-3 text-sm leading-6 text-stone-400">
                Больше кадров делает GIF плавнее, но увеличивает итоговый размер файла.
              </p>
            </div>

            <div className="grid gap-4 lg:grid-cols-[1fr_0.88fr]">
              <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-4">
                <p className="text-sm font-medium text-stone-200">Текущий статус</p>
                <p className="mt-3 text-sm leading-6 text-stone-300">{status}</p>
              </section>

              <section className="rounded-3xl border border-white/10 bg-gradient-to-br from-white/[0.05] to-transparent p-4">
                <p className="text-sm font-medium text-stone-200">Сводка файла</p>
                <dl className="mt-3 space-y-2 text-sm text-stone-300">
                  <div className="flex items-center justify-between gap-3">
                    <dt>Имя</dt>
                    <dd className="max-w-[12rem] truncate text-right">
                      {selectedFile?.name || "Не выбрано"}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt>Размер</dt>
                    <dd>{formatBytes(selectedFile?.size)}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt>Preset</dt>
                    <dd className="capitalize">{qualityPreset}</dd>
                  </div>
                </dl>
              </section>
            </div>

            <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-stone-200">Результат</p>
                  <p className="mt-2 text-sm leading-6 text-stone-400">
                    После конвертации здесь появятся предпросмотр GIF и ссылка на скачивание.
                  </p>
                </div>
                {result ? (
                  <a
                    className="rounded-full border border-amber-300/40 px-4 py-2 text-sm font-medium text-amber-200 transition hover:bg-amber-300/10"
                    download={result.fileName}
                    href={result.gifUrl}
                  >
                    Скачать GIF
                  </a>
                ) : null}
              </div>

              {result ? (
                <div className="mt-5 grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
                  <div className="overflow-hidden rounded-3xl border border-white/10 bg-stone-900/80">
                    <img
                      alt="GIF preview"
                      className="h-full w-full object-contain"
                      src={result.gifUrl}
                    />
                  </div>
                  <div className="rounded-3xl border border-white/10 bg-stone-900/40 p-4">
                    <p className="text-sm font-medium text-stone-200">Параметры результата</p>
                    <dl className="mt-3 space-y-2 text-sm text-stone-300">
                      <div className="flex items-center justify-between gap-3">
                        <dt>Файл</dt>
                        <dd className="max-w-[12rem] truncate text-right">{result.fileName}</dd>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <dt>Preset</dt>
                        <dd className="capitalize">{result.options.qualityPreset}</dd>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <dt>Ширина</dt>
                        <dd>{result.options.width}px</dd>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <dt>FPS</dt>
                        <dd>{result.options.fps}</dd>
                      </div>
                    </dl>
                  </div>
                </div>
              ) : (
                <div className="mt-5 rounded-3xl border border-dashed border-white/10 bg-stone-900/30 p-6 text-sm text-stone-500">
                  Предпросмотр появится после успешной конвертации.
                </div>
              )}
            </section>

            <button
              className="w-full rounded-full bg-stone-100 px-5 py-4 text-sm font-semibold text-stone-950 transition hover:bg-amber-200 disabled:cursor-not-allowed disabled:bg-stone-500"
              disabled={isSubmitting}
              type="submit"
            >
              {isSubmitting ? "Конвертация..." : "Конвертировать в GIF"}
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
