import React, { useState } from 'react';
import {
  Check,
  Edit3,
  ExternalLink,
  Globe,
  Plus,
  Trash2,
} from 'lucide-react';
import { useManhwa } from '../../context/ManhwaContext';
import { SocialPlatform } from '../../types/manhwa';
import {
  SOCIAL_PLATFORMS,
  validateSocialHandle,
} from '../../utils/manhwaLogic';
import { MediaImage } from './MediaAsset';

export function AboutView() {
  const {
    aboutProfile,
    updateAboutInfo,
    updateFounderAvatar,
    addSocialHandle,
    removeSocialHandle,
    addToast,
  } = useManhwa();

  const [editingBio, setEditingBio] = useState(false);
  const [headline, setHeadline] = useState(aboutProfile.headline);
  const [story, setStory] = useState(aboutProfile.story);
  const [founderName, setFounderName] = useState(aboutProfile.founderName);
  const [founderRole, setFounderRole] = useState(aboutProfile.founderRole);

  // Add Social Media Handle Form
  const [platform, setPlatform] = useState<SocialPlatform>('Instagram');
  const [handle, setHandle] = useState('');
  const [url, setUrl] = useState('');
  const [label, setLabel] = useState('');
  const [handleError, setHandleError] = useState<string | null>(null);

  function handleSaveBio(e: React.FormEvent) {
    e.preventDefault();
    updateAboutInfo({
      headline: headline.trim() || aboutProfile.headline,
      story: story.trim() || aboutProfile.story,
      founderName: founderName.trim() || aboutProfile.founderName,
      founderRole: founderRole.trim() || aboutProfile.founderRole,
    });
    setEditingBio(false);
  }

  function handleAddHandle(e: React.FormEvent) {
    e.preventDefault();
    setHandleError(null);
    const check = validateSocialHandle({ platform, handle, url });
    if (!check.valid) {
      setHandleError(check.error || 'Invalid social handle');
      return;
    }
    addSocialHandle({
      platform,
      handle: handle.trim(),
      url: check.normalizedUrl,
      label: label.trim() || undefined,
    });
    setHandle('');
    setUrl('');
    setLabel('');
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6">
      {/* Editorial About Header */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 sm:p-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
          <div className="flex items-start gap-4">
            <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700">
              <MediaImage
                srcRef={aboutProfile.founderAvatarRef}
                alt={aboutProfile.founderName}
              />
            </div>
            <div>
              <p className="text-xs font-bold accent-text">
                About {aboutProfile.siteTitle}
              </p>
              <h1 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                {aboutProfile.headline}
              </h1>
              <p className="mt-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                {aboutProfile.founderName} · {aboutProfile.founderRole}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setEditingBio((v) => !v)}
            className="inline-flex items-center gap-1.5 self-start rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 shrink-0"
          >
            <Edit3 className="h-3.5 w-3.5" />
            <span>{editingBio ? 'Cancel Edit' : 'Edit Owner Bio'}</span>
          </button>
        </div>

        {editingBio ? (
          <form onSubmit={handleSaveBio} className="mt-6 space-y-4 border-t border-slate-200 pt-5 dark:border-slate-800">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Owner / Studio Name
                </label>
                <input
                  type="text"
                  value={founderName}
                  onChange={(e) => setFounderName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Owner Role
                </label>
                <input
                  type="text"
                  value={founderRole}
                  onChange={(e) => setFounderRole(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Upload Owner Photo
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) updateFounderAvatar(file);
                }}
                className="text-xs text-slate-500 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-xs file:font-semibold dark:file:bg-slate-800 dark:file:text-slate-200"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Headline
              </label>
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Story & Mission
              </label>
              <textarea
                rows={4}
                value={story}
                onChange={(e) => setStory(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-bold accent-bg"
            >
              <Check className="h-4 w-4" />
              <span>Save About Section</span>
            </button>
          </form>
        ) : (
          <p className="mt-5 text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base">
            {aboutProfile.story}
          </p>
        )}
      </section>

      {/* Owner Social Media Handles Directory & Uploader */}
      <div className="grid gap-8 lg:grid-cols-12">
        <section className="space-y-4 lg:col-span-7">
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Official Social Media Handles
          </h2>

          {aboutProfile.socialHandles.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
              <p className="text-sm font-semibold">
                No social media handles added yet
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Use the form on the right to upload your official social links.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {aboutProfile.socialHandles.map((item) => (
                <article
                  key={item.id}
                  className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl accent-soft-bg">
                      <Globe className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        {item.platform}
                      </p>
                      <p className="truncate font-display text-base font-bold text-slate-900 dark:text-white">
                        {item.handle}
                      </p>
                      {item.label && (
                        <p className="truncate text-xs text-slate-600 dark:text-slate-300">
                          {item.label}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Visit ${item.platform} ${item.handle}`}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <span>Open</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                    <button
                      type="button"
                      onClick={() => removeSocialHandle(item.id)}
                      aria-label={`Remove ${item.platform} handle`}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Add Social Handle Form */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 lg:col-span-5">
          <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Upload Your Social Media Handle
          </h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Add your Instagram, YouTube, Discord, X, TikTok, or website link for readers.
          </p>

          {handleError && (
            <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
              {handleError}
            </div>
          )}

          <form onSubmit={handleAddHandle} noValidate className="mt-4 space-y-3.5">
            <div>
              <label
                htmlFor="social-platform"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Platform
              </label>
              <select
                id="social-platform"
                value={platform}
                onChange={(e) => setPlatform(e.target.value as SocialPlatform)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                {SOCIAL_PLATFORMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="social-handle"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Handle / Username
              </label>
              <input
                id="social-handle"
                type="text"
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
                placeholder="@promiseme_official"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                required
              />
            </div>

            <div>
              <label
                htmlFor="social-url"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Profile URL
              </label>
              <input
                id="social-url"
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://instagram.com/promiseme_official"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                required
              />
            </div>

            <div>
              <label
                htmlFor="social-note"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Note for Fans (optional)
              </label>
              <input
                id="social-note"
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="Episode teasers & art streams"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <button
              type="submit"
              onClick={() => {
                if (!handle.trim() || !url.trim()) {
                  addToast({
                    type: 'info',
                    title: 'Enter handle and URL to add',
                  });
                }
              }}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-bold accent-bg"
            >
              <Plus className="h-4 w-4" />
              <span>Add Social Handle</span>
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
