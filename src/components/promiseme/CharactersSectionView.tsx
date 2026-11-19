import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Edit3,
  Plus,
  Ruler,
  Scale,
  Search,
  Shield,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { useManhwa } from '../../context/ManhwaContext';
import { ManhwaCharacter } from '../../types/manhwa';
import {
  filterCharacters,
  validateCharacterInput,
} from '../../utils/manhwaLogic';
import { MediaImage } from './MediaAsset';

export function CharactersSectionView() {
  const {
    seriesList,
    characters,
    selectedCharacterSeriesId,
    setSelectedCharacterSeriesId,
    addCharacter,
    updateCharacter,
    deleteCharacter,
    openSeries,
    setActiveSection,
    addToast,
  } = useManhwa();

  const [query, setQuery] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [seriesId, setSeriesId] = useState<string>(
    selectedCharacterSeriesId !== 'all'
      ? selectedCharacterSeriesId
      : seriesList[0]?.id || ''
  );
  const [name, setName] = useState('');
  const [role, setRole] = useState('Protagonist');
  const [height, setHeight] = useState('');
  const [weight, setWeight] = useState('');
  const [powerLevel, setPowerLevel] = useState('');
  const [description, setDescription] = useState('');
  const [backstory, setBackstory] = useState('');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const filteredCharacters = useMemo(
    () => filterCharacters(characters, selectedCharacterSeriesId, query),
    [characters, selectedCharacterSeriesId, query]
  );

  function openNewCharacterForm() {
    setEditingId(null);
    setSeriesId(
      selectedCharacterSeriesId !== 'all'
        ? selectedCharacterSeriesId
        : seriesList[0]?.id || ''
    );
    setName('');
    setRole('Protagonist');
    setHeight('');
    setWeight('');
    setPowerLevel('');
    setDescription('');
    setBackstory('');
    setAvatarFile(null);
    setAvatarPreview(null);
    setFormError(null);
    setFormOpen(true);
  }

  function startEditCharacter(char: ManhwaCharacter) {
    setEditingId(char.id);
    setSeriesId(char.seriesId);
    setName(char.name);
    setRole(char.role);
    setHeight(char.height);
    setWeight(char.weight);
    setPowerLevel(char.powerLevel);
    setDescription(char.description);
    setBackstory(char.backstory);
    setAvatarFile(null);
    setAvatarPreview(null);
    setFormError(null);
    setFormOpen(true);
  }

  function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] || null;
    setAvatarFile(file);
    if (file) {
      const reader = new FileReader();
      reader.onload = () => setAvatarPreview(String(reader.result));
      reader.readAsDataURL(file);
    } else {
      setAvatarPreview(null);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    const check = validateCharacterInput({
      seriesId,
      name,
      height,
      weight,
      powerLevel,
      description,
      backstory,
    });
    if (!check.valid) {
      setFormError(check.error || 'Please complete all character fields.');
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        await updateCharacter(editingId, {
          seriesId,
          name,
          role,
          avatarFile,
          height,
          weight,
          powerLevel,
          description,
          backstory,
        });
      } else {
        await addCharacter({
          seriesId,
          name,
          role,
          avatarFile,
          height,
          weight,
          powerLevel,
          description,
          backstory,
        });
      }
      setFormOpen(false);
      setEditingId(null);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Unable to save character.';
      setFormError(msg);
      addToast({ type: 'error', title: 'Character save failed', message: msg });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-xs font-bold accent-text">
            Manhwa Character Codex · Cast & Lore Profiles
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Characters & Power Profiles
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
            Showcase every character from your uploaded Manhwa with Height, Weight, Power Level, Description, Backstory, and portrait art.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => (formOpen ? setFormOpen(false) : openNewCharacterForm())}
            className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold accent-bg whitespace-nowrap"
          >
            {formOpen ? <X className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
            <span>{formOpen ? 'Close Form' : 'Add Character'}</span>
          </button>
        </div>
      </div>

      {/* Add / Edit Character Studio inside Characters Section */}
      {formOpen && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-200 pb-4 dark:border-slate-800">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              {editingId ? 'Edit Character Profile' : 'Add Character to Manhwa'}
            </h2>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            >
              Cancel
            </button>
          </div>

          {formError && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200"
            >
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="char-series"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Select Manhwa Series
                </label>
                <select
                  id="char-series"
                  value={seriesId}
                  onChange={(e) => setSeriesId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  {seriesList.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="char-name"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Character Name
                </label>
                <input
                  id="char-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Jin-Woo Mori"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="char-role"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Role / Title
                </label>
                <input
                  id="char-role"
                  type="text"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="Protagonist, Rival, Antagonist..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="char-height"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Height
                </label>
                <input
                  id="char-height"
                  type="text"
                  value={height}
                  onChange={(e) => setHeight(e.target.value)}
                  placeholder="e.g., 184 cm (6'0&quot;)"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="char-weight"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Weight
                </label>
                <input
                  id="char-weight"
                  type="text"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  placeholder="e.g., 77 kg (170 lbs)"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="char-power"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Power Level
                </label>
                <input
                  id="char-power"
                  type="text"
                  value={powerLevel}
                  onChange={(e) => setPowerLevel(e.target.value)}
                  placeholder="e.g., S-Rank · 9,800 Aura"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  required
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="char-avatar"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Character Portrait Image (optional — uses Manhwa cover if left blank)
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <input
                  id="char-avatar"
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarChange}
                  className="block flex-1 text-xs text-slate-600 file:mr-3 file:rounded-xl file:border-0 file:bg-slate-100 file:px-3.5 file:py-2 file:text-xs file:font-semibold file:text-slate-800 hover:file:bg-slate-200 dark:text-slate-300 dark:file:bg-slate-800 dark:file:text-slate-100"
                />
                {avatarPreview && (
                  <img
                    src={avatarPreview}
                    alt="Character preview"
                    className="h-12 w-12 rounded-xl border border-slate-200 object-cover dark:border-slate-700"
                  />
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="char-description"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Description (Appearance & Abilities)
              </label>
              <textarea
                id="char-description"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe weapon style, visual design, fighting traits..."
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                required
              />
            </div>

            <div>
              <label
                htmlFor="char-backstory"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Backstory
              </label>
              <textarea
                id="char-backstory"
                rows={3}
                value={backstory}
                onChange={(e) => setBackstory(e.target.value)}
                placeholder="Write this character's origin story, clan, or motivation..."
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                required
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold accent-bg disabled:opacity-50"
              >
                <Plus className="h-4 w-4" />
                <span>
                  {saving
                    ? 'Saving...'
                    : editingId
                      ? 'Save Character Changes'
                      : 'Save Character'}
                </span>
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Filter by Uploaded/Original Manhwa & Search */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <label
            htmlFor="filter-char-series"
            className="text-xs font-semibold text-slate-600 dark:text-slate-400"
          >
            Manhwa:
          </label>
          <select
            id="filter-char-series"
            value={selectedCharacterSeriesId}
            onChange={(e) => setSelectedCharacterSeriesId(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          >
            <option value="all">All Manhwas ({characters.length})</option>
            {seriesList.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title} ({characters.filter((c) => c.seriesId === s.id).length})
              </option>
            ))}
          </select>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <label htmlFor="character-search" className="sr-only">
            Search characters
          </label>
          <input
            id="character-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, power level, or lore..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>
      </div>

      {/* Character Roster Grid */}
      {filteredCharacters.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center dark:border-slate-800 dark:bg-slate-900">
          <p className="font-display text-lg font-bold text-slate-900 dark:text-white">
            No characters added for this Manhwa yet
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Add your protagonist, rival, or villain with Height, Weight, Power Level, Description, and Backstory.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={openNewCharacterForm}
              className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold accent-bg"
            >
              <UserPlus className="h-4 w-4" />
              <span>Add First Character</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('upload')}
              className="rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
            >
              Upload New Manhwa
            </button>
          </div>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {filteredCharacters.map((char) => {
            const parentSeries = seriesList.find((s) => s.id === char.seriesId);
            return (
              <article
                key={char.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-4 min-w-0">
                      <div className="h-20 w-16 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-800">
                        <MediaImage
                          srcRef={char.avatarRef || parentSeries?.coverRef}
                          alt={char.name}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold accent-text">
                          {parentSeries?.title || 'Uploaded Manhwa'} · {char.role}
                        </p>
                        <h3 className="mt-0.5 truncate font-display text-xl font-extrabold text-slate-900 dark:text-white">
                          {char.name}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                          {char.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEditCharacter(char)}
                        aria-label={`Edit character ${char.name}`}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteCharacter(char.id)}
                        aria-label={`Delete character ${char.name}`}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Height / Weight / Power Level Grid */}
                  <div className="mt-4 grid grid-cols-3 divide-x divide-slate-200 rounded-xl border border-slate-200 bg-slate-50 py-2.5 dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-950">
                    <div className="px-3">
                      <p className="flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        <Ruler className="h-3 w-3" />
                        <span>Height</span>
                      </p>
                      <p className="mt-0.5 truncate font-mono text-xs font-bold text-slate-900 dark:text-white tabular-nums">
                        {char.height}
                      </p>
                    </div>
                    <div className="px-3">
                      <p className="flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        <Scale className="h-3 w-3" />
                        <span>Weight</span>
                      </p>
                      <p className="mt-0.5 truncate font-mono text-xs font-bold text-slate-900 dark:text-white tabular-nums">
                        {char.weight}
                      </p>
                    </div>
                    <div className="px-3">
                      <p className="flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        <Shield className="h-3 w-3 accent-text" />
                        <span>Power Level</span>
                      </p>
                      <p className="mt-0.5 truncate font-mono text-xs font-bold accent-text tabular-nums">
                        {char.powerLevel}
                      </p>
                    </div>
                  </div>

                  {/* Backstory */}
                  <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Backstory
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                      {char.backstory}
                    </p>
                  </div>
                </div>

                {parentSeries && (
                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                    <span className="text-slate-500 dark:text-slate-400">
                      {parentSeries.genre} · {parentSeries.episodes.length} Ep
                    </span>
                    <button
                      type="button"
                      onClick={() => openSeries(parentSeries.id)}
                      className="inline-flex items-center gap-1.5 font-bold accent-text hover:underline"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      <span>Read {parentSeries.title}</span>
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
