import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  FileText,
  ImagePlus,
  Trash2,
  Upload,
} from 'lucide-react';
import { useManhwa } from '../../context/ManhwaContext';
import { EpisodeFormat, ManhwaGenre } from '../../types/manhwa';
import { MANHWA_GENRES, validateEpisodeUpload } from '../../utils/manhwaLogic';

export function UploadManhwaView() {
  const {
    seriesList,
    voices,
    readerHandle,
    createSeriesWithEpisode,
    addEpisodeToSeries,
    addToast,
  } = useManhwa();

  const [uploadTarget, setUploadTarget] = useState<'new-series' | 'existing'>(
    'new-series'
  );
  const [selectedSeriesId, setSelectedSeriesId] = useState<string>(
    seriesList[0]?.id || ''
  );

  // Series fields
  const [title, setTitle] = useState('');
  const [creator, setCreator] = useState(readerHandle.replace(/^u\//, ''));
  const [genre, setGenre] = useState<ManhwaGenre>('Action');
  const [synopsis, setSynopsis] = useState('');
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);

  // Episode fields
  const [episodeTitle, setEpisodeTitle] = useState('');
  const [format, setFormat] = useState<EpisodeFormat>('images');
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [voiceTrackId, setVoiceTrackId] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function handleCoverChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] || null;
    setCoverFile(file);
    if (file) {
      const reader = new FileReader();
      reader.onload = () => setCoverPreview(String(reader.result));
      reader.readAsDataURL(file);
    } else {
      setCoverPreview(null);
    }
  }

  function handlePanelImagesChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      setImageFiles((prev) => [...prev, ...files]);
    }
  }

  function movePanel(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= imageFiles.length) return;
    const copy = [...imageFiles];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    setImageFiles(copy);
  }

  function removePanel(idx: number) {
    setImageFiles((prev) => prev.filter((_, i) => i !== idx));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (uploadTarget === 'new-series') {
      if (!title.trim() || title.trim().length < 2) {
        setErrorMsg('Series title must be at least 2 characters.');
        return;
      }
      if (!synopsis.trim() || synopsis.trim().length < 8) {
        setErrorMsg('Please write a brief synopsis (at least 8 characters).');
        return;
      }
    }

    const epCheck = validateEpisodeUpload({
      title: episodeTitle,
      format,
      imageCount: imageFiles.length,
      hasPdf: Boolean(pdfFile),
    });
    if (!epCheck.valid) {
      setErrorMsg(epCheck.error || 'Please check episode inputs.');
      return;
    }

    setSubmitting(true);
    try {
      if (uploadTarget === 'new-series') {
        await createSeriesWithEpisode({
          title,
          creator,
          genre,
          synopsis,
          coverFile,
          episodeTitle,
          format,
          imageFiles,
          pdfFile,
          voiceTrackId: voiceTrackId || undefined,
        });
      } else {
        await addEpisodeToSeries({
          seriesId: selectedSeriesId,
          episodeTitle,
          format,
          imageFiles,
          pdfFile,
          voiceTrackId: voiceTrackId || undefined,
        });
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Failed to publish manhwa.';
      setErrorMsg(msg);
      addToast({ type: 'error', title: 'Upload failed', message: msg });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Upload Manhwa Studio
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
          Publish high-graphics vertical comic panels (PNG, JPG, WEBP) or upload complete chapters in PDF format—no verification required.
        </p>
      </div>

      {/* Mode Switch */}
      <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-900">
        <button
          type="button"
          onClick={() => setUploadTarget('new-series')}
          className={`rounded-lg px-4 py-2 text-xs font-bold transition-colors ${
            uploadTarget === 'new-series'
              ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          New Manhwa Series
        </button>
        <button
          type="button"
          onClick={() => setUploadTarget('existing')}
          className={`rounded-lg px-4 py-2 text-xs font-bold transition-colors ${
            uploadTarget === 'existing'
              ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Add Episode to Existing Series
        </button>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200"
        >
          {errorMsg}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        noValidate
        className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
      >
        {uploadTarget === 'new-series' ? (
          <div className="space-y-4 border-b border-slate-200 pb-6 dark:border-slate-800">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              01. Series Details & Cover Art
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="series-title"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Manhwa Title
                </label>
                <input
                  id="series-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Crimson Monarch"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="series-creator"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Creator / Studio Name
                </label>
                <input
                  id="series-creator"
                  type="text"
                  value={creator}
                  onChange={(e) => setCreator(e.target.value)}
                  placeholder="Your studio or pen name"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="series-genre"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Genre
                </label>
                <select
                  id="series-genre"
                  value={genre}
                  onChange={(e) => setGenre(e.target.value as ManhwaGenre)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  {MANHWA_GENRES.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="series-cover"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Cover Poster (3:4 High-Res Image)
                </label>
                <input
                  id="series-cover"
                  type="file"
                  accept="image/*"
                  onChange={handleCoverChange}
                  className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-xl file:border-0 file:bg-slate-100 file:px-3.5 file:py-2 file:text-xs file:font-semibold file:text-slate-800 hover:file:bg-slate-200 dark:text-slate-300 dark:file:bg-slate-800 dark:file:text-slate-100"
                />
              </div>
            </div>

            {coverPreview && (
              <div className="flex items-center gap-3">
                <img
                  src={coverPreview}
                  alt="Cover preview"
                  className="h-24 w-18 rounded-xl border border-slate-200 object-cover dark:border-slate-700"
                />
                <span className="text-xs text-slate-500">
                  Cover ready ({coverFile?.name})
                </span>
              </div>
            )}

            <div>
              <label
                htmlFor="series-synopsis"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Synopsis
              </label>
              <textarea
                id="series-synopsis"
                rows={3}
                value={synopsis}
                onChange={(e) => setSynopsis(e.target.value)}
                placeholder="Describe your story premise..."
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                required
              />
            </div>
          </div>
        ) : (
          <div className="border-b border-slate-200 pb-6 dark:border-slate-800">
            <label
              htmlFor="existing-series-select"
              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Choose Series
            </label>
            <select
              id="existing-series-select"
              value={selectedSeriesId}
              onChange={(e) => setSelectedSeriesId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              {seriesList.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title} ({s.episodes.length} episodes)
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Episode Upload Section */}
        <div className="space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            {uploadTarget === 'new-series'
              ? '02. First Chapter Upload (Images or PDF)'
              : 'New Episode Upload (Images or PDF)'}
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="episode-title"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Episode Title
              </label>
              <input
                id="episode-title"
                type="text"
                value={episodeTitle}
                onChange={(e) => setEpisodeTitle(e.target.value)}
                placeholder="e.g., Episode 1: Awakening"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                required
              />
            </div>

            <div>
              <label
                htmlFor="episode-voice"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Attach Voice Track (optional)
              </label>
              <select
                id="episode-voice"
                value={voiceTrackId}
                onChange={(e) => setVoiceTrackId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                <option value="">No voice attached</option>
                {voices.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.title} ({v.speaker})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Format Toggle */}
          <div>
            <span className="mb-2 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Manhwa Upload Format
            </span>
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setFormat('images')}
                className={`flex items-center gap-3 rounded-xl border p-4 text-left transition-colors ${
                  format === 'images'
                    ? 'accent-border accent-soft-bg'
                    : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50'
                }`}
              >
                <ImagePlus className="h-5 w-5 shrink-0 accent-text" />
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    High-Graphics Images
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    PNG, JPG, WEBP, AVIF vertical webtoon strips
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setFormat('pdf')}
                className={`flex items-center gap-3 rounded-xl border p-4 text-left transition-colors ${
                  format === 'pdf'
                    ? 'accent-border accent-soft-bg'
                    : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50'
                }`}
              >
                <FileText className="h-5 w-5 shrink-0 accent-text" />
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    PDF Manhwa Format (.pdf)
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Upload complete comic chapters as a single PDF
                  </p>
                </div>
              </button>
            </div>
          </div>

          {format === 'images' ? (
            <div className="space-y-3">
              <label
                htmlFor="panel-images-input"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Select High-Resolution Comic Panels (multiple allowed)
              </label>
              <input
                id="panel-images-input"
                type="file"
                accept="image/*"
                multiple
                onChange={handlePanelImagesChange}
                className="block w-full rounded-xl border border-dashed border-slate-300 p-4 text-xs text-slate-600 file:mr-4 file:rounded-xl file:border-0 file:bg-slate-100 file:px-4 file:py-2 file:text-xs file:font-bold file:text-slate-800 hover:file:bg-slate-200 dark:border-slate-700 dark:text-slate-300 dark:file:bg-slate-800 dark:file:text-slate-100"
              />

              {imageFiles.length > 0 && (
                <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Panel Order ({imageFiles.length} pages)
                  </p>
                  {imageFiles.map((file, idx) => (
                    <div
                      key={`${file.name}_${idx}`}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-900"
                    >
                      <span className="truncate font-medium text-slate-800 dark:text-slate-200">
                        {idx + 1}. {file.name} ({Math.round(file.size / 1024)} KB)
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => movePanel(idx, -1)}
                          disabled={idx === 0}
                          aria-label={`Move panel ${idx + 1} up`}
                          className="rounded p-1 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-800"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => movePanel(idx, 1)}
                          disabled={idx === imageFiles.length - 1}
                          aria-label={`Move panel ${idx + 1} down`}
                          className="rounded p-1 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-800"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removePanel(idx)}
                          aria-label={`Remove panel ${idx + 1}`}
                          className="rounded p-1 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div>
              <label
                htmlFor="pdf-file-input"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Upload Manhwa PDF File (.pdf)
              </label>
              <input
                id="pdf-file-input"
                type="file"
                accept="application/pdf,.pdf"
                onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
                className="block w-full rounded-xl border border-dashed border-slate-300 p-4 text-xs text-slate-600 file:mr-4 file:rounded-xl file:border-0 file:bg-slate-100 file:px-4 file:py-2 file:text-xs file:font-bold file:text-slate-800 hover:file:bg-slate-200 dark:border-slate-700 dark:text-slate-300 dark:file:bg-slate-800 dark:file:text-slate-100"
              />
              {pdfFile && (
                <p className="mt-2 text-xs font-medium accent-text">
                  Ready to publish: {pdfFile.name} (
                  {(pdfFile.size / (1024 * 1024)).toFixed(2)} MB)
                </p>
              )}
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-bold accent-bg transition-colors disabled:opacity-50"
        >
          <Upload className="h-4 w-4" />
          <span>
            {submitting
              ? 'Publishing to Reader...'
              : uploadTarget === 'new-series'
                ? 'Publish Manhwa Series'
                : 'Publish Episode'}
          </span>
        </button>
      </form>
    </div>
  );
}
