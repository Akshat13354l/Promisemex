import React, { useMemo, useState } from 'react';
import {
  ArrowBigDown,
  ArrowBigUp,
  Flame,
  MessageSquare,
  Plus,
  Search,
  Send,
  Sparkles,
  TrendingUp,
  UserCheck,
} from 'lucide-react';
import { useManhwa } from '../../context/ManhwaContext';
import { RedditChannel, RedditComment } from '../../types/manhwa';
import {
  countTotalComments,
  REDDIT_CHANNELS,
  RedditSortMode,
  sortRedditPosts,
} from '../../utils/manhwaLogic';
import { MediaImage } from './MediaAsset';

function CommentNode({
  comment,
  postId,
  depth = 0,
  onVote,
  onReply,
}: {
  comment: RedditComment;
  postId: string;
  depth?: number;
  onVote: (postId: string, commentId: string, dir: 1 | -1) => void;
  onReply: (postId: string, body: string, parentId: string) => void;
}) {
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyText, setReplyText] = useState('');

  function submitReply(e: React.FormEvent) {
    e.preventDefault();
    if (!replyText.trim()) return;
    onReply(postId, replyText, comment.id);
    setReplyText('');
    setReplyOpen(false);
  }

  return (
    <div className={depth > 0 ? 'mt-3 pl-4 border-l border-slate-200 dark:border-slate-800' : 'mt-4'}>
      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span className="font-bold text-slate-800 dark:text-slate-200">
          {comment.author}
        </span>
        <span aria-hidden="true">·</span>
        <span>{new Date(comment.createdAt).toLocaleDateString()}</span>
      </div>
      <p className="mt-1 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
        {comment.body}
      </p>

      <div className="mt-1.5 flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            onClick={() => onVote(postId, comment.id, 1)}
            aria-label="Upvote comment"
            className={`rounded p-0.5 hover:bg-slate-100 dark:hover:bg-slate-800 ${
              comment.userVote === 1 ? 'text-orange-600' : ''
            }`}
          >
            <ArrowBigUp className="h-4 w-4" />
          </button>
          <span className="font-mono font-semibold tabular-nums">
            {comment.score}
          </span>
          <button
            type="button"
            onClick={() => onVote(postId, comment.id, -1)}
            aria-label="Downvote comment"
            className={`rounded p-0.5 hover:bg-slate-100 dark:hover:bg-slate-800 ${
              comment.userVote === -1 ? 'text-indigo-600' : ''
            }`}
          >
            <ArrowBigDown className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setReplyOpen((v) => !v)}
          className="font-semibold hover:text-slate-900 dark:hover:text-white"
        >
          Reply
        </button>
      </div>

      {replyOpen && (
        <form onSubmit={submitReply} className="mt-2.5 flex gap-2">
          <input
            type="text"
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            placeholder="Write a nested reply..."
            className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            required
          />
          <button
            type="submit"
            className="rounded-xl px-3 py-1.5 text-xs font-bold accent-bg"
          >
            Reply
          </button>
        </form>
      )}

      {comment.replies.map((child) => (
        <CommentNode
          key={child.id}
          comment={child}
          postId={postId}
          depth={depth + 1}
          onVote={onVote}
          onReply={onReply}
        />
      ))}
    </div>
  );
}

export function RedditCommunityView() {
  const {
    readerHandle,
    setReaderHandle,
    redditPosts,
    createRedditPost,
    voteRedditPost,
    addRedditComment,
    voteRedditComment,
    liveChatMessages,
    sendLiveChatMessage,
  } = useManhwa();

  const [tab, setTab] = useState<'threads' | 'live-chat'>('threads');
  const [channel, setChannel] = useState<'all' | RedditChannel>('all');
  const [sortMode, setSortMode] = useState<RedditSortMode>('hot');
  const [query, setQuery] = useState('');

  // Handle switcher (No verification!)
  const [editingHandle, setEditingHandle] = useState(false);
  const [handleDraft, setHandleDraft] = useState(readerHandle);

  // Create Post Form
  const [composerOpen, setComposerOpen] = useState(false);
  const [postChannel, setPostChannel] = useState<RedditChannel>('r/promiseme');
  const [postTitle, setPostTitle] = useState('');
  const [postBody, setPostBody] = useState('');
  const [postImage, setPostImage] = useState<File | null>(null);

  // Expanded comments & comment drafts per post
  const [expandedPostIds, setExpandedPostIds] = useState<string[]>([
    redditPosts[0]?.id || '',
  ]);
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});

  // Live Chat state
  const [chatChannel, setChatChannel] = useState<RedditChannel>('r/promiseme');
  const [chatDraft, setChatDraft] = useState('');

  const sortedPosts = useMemo(
    () => sortRedditPosts(redditPosts, sortMode, channel, query),
    [redditPosts, sortMode, channel, query]
  );

  const visibleLiveChat = useMemo(
    () => liveChatMessages.filter((m) => m.channel === chatChannel),
    [liveChatMessages, chatChannel]
  );

  async function handleCreatePost(e: React.FormEvent) {
    e.preventDefault();
    if (!postTitle.trim() || !postBody.trim()) return;
    await createRedditPost({
      channel: postChannel,
      title: postTitle,
      body: postBody,
      imageFile: postImage,
    });
    setPostTitle('');
    setPostBody('');
    setPostImage(null);
    setComposerOpen(false);
  }

  function toggleExpand(postId: string) {
    setExpandedPostIds((prev) =>
      prev.includes(postId)
        ? prev.filter((id) => id !== postId)
        : [...prev, postId]
    );
  }

  function handleSendChat(e: React.FormEvent) {
    e.preventDefault();
    if (!chatDraft.trim()) return;
    sendLiveChatMessage(chatChannel, chatDraft);
    setChatDraft('');
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      {/* Header + No-Verification Handle Bar */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold accent-text">
            <UserCheck className="h-4 w-4" />
            <span>Open Community · Zero Email or OTP Verification</span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-extrabold text-slate-900 dark:text-white">
            promiseme Reddit Lounge & Chat
          </h1>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Post threads, upvote panels, reply in nested discussions, or chat live as{' '}
            <strong className="font-mono text-slate-900 dark:text-white">
              {readerHandle}
            </strong>
            .
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {editingHandle ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setReaderHandle(handleDraft);
                setEditingHandle(false);
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={handleDraft}
                onChange={(e) => setHandleDraft(e.target.value)}
                aria-label="Custom username handle"
                className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
              <button
                type="submit"
                className="rounded-xl px-3 py-1.5 text-xs font-bold accent-bg"
              >
                Save
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => {
                setHandleDraft(readerHandle);
                setEditingHandle(true);
              }}
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Change Handle ({readerHandle})
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setTab('threads');
              setComposerOpen((v) => !v);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold accent-bg"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Create Post</span>
          </button>
        </div>
      </div>

      {/* Mode Tabs: Reddit Threads vs Live Chat */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setTab('threads')}
            className={`rounded-lg px-4 py-2 text-xs font-bold transition-colors ${
              tab === 'threads'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Reddit Threads ({redditPosts.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('live-chat')}
            className={`rounded-lg px-4 py-2 text-xs font-bold transition-colors ${
              tab === 'live-chat'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Live Chat Channels ({liveChatMessages.length})
          </button>
        </div>
      </div>

      {tab === 'threads' ? (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Channels Sidebar */}
          <aside className="space-y-3 lg:col-span-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                Sub-Communities
              </p>
              <div className="mt-2.5 space-y-1">
                <button
                  type="button"
                  onClick={() => setChannel('all')}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold ${
                    channel === 'all'
                      ? 'accent-soft-bg'
                      : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  <span>All Feeds</span>
                  <span className="font-mono tabular-nums">
                    {redditPosts.length}
                  </span>
                </button>
                {REDDIT_CHANNELS.map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => setChannel(ch)}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold ${
                      channel === ch
                        ? 'accent-soft-bg'
                        : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span>{ch}</span>
                    <span className="font-mono tabular-nums">
                      {redditPosts.filter((p) => p.channel === ch).length}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </aside>

          {/* Main Reddit Feed */}
          <div className="space-y-4 lg:col-span-9">
            {composerOpen && (
              <form
                onSubmit={handleCreatePost}
                className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
              >
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  New Reddit Post (Posting as {readerHandle})
                </h2>
                <div className="grid gap-3 sm:grid-cols-3">
                  <select
                    aria-label="Select community channel"
                    value={postChannel}
                    onChange={(e) =>
                      setPostChannel(e.target.value as RedditChannel)
                    }
                    className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    {REDDIT_CHANNELS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={postTitle}
                    onChange={(e) => setPostTitle(e.target.value)}
                    placeholder="Post title..."
                    className="sm:col-span-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    required
                  />
                </div>
                <textarea
                  rows={3}
                  value={postBody}
                  onChange={(e) => setPostBody(e.target.value)}
                  placeholder="Share art previews, chapter theories, or upload feedback..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  required
                />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setPostImage(e.target.files?.[0] || null)}
                    className="text-xs text-slate-500 file:mr-2 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-xs file:font-semibold dark:file:bg-slate-800 dark:file:text-slate-200"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setComposerOpen(false)}
                      className="rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="rounded-xl px-4 py-2 text-xs font-bold accent-bg"
                    >
                      Publish Post
                    </button>
                  </div>
                </div>
              </form>
            )}

            {/* Sort & Search Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-1.5">
                {(
                  [
                    { id: 'hot', label: 'Hot', icon: <Flame className="h-3.5 w-3.5" /> },
                    { id: 'new', label: 'New', icon: <Sparkles className="h-3.5 w-3.5" /> },
                    { id: 'top', label: 'Top', icon: <TrendingUp className="h-3.5 w-3.5" /> },
                  ] as const
                ).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSortMode(s.id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold ${
                      sortMode === s.id
                        ? 'accent-soft-bg'
                        : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    {s.icon}
                    <span>{s.label}</span>
                  </button>
                ))}
              </div>

              <div className="relative flex-1 max-w-xs">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search threads..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </div>

            {/* Posts */}
            {sortedPosts.map((post) => {
              const totalComments = countTotalComments(post.comments);
              const isExpanded = expandedPostIds.includes(post.id);
              return (
                <article
                  key={post.id}
                  className="flex gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                >
                  {/* Reddit Vote Column */}
                  <div className="flex flex-col items-center gap-1 pt-0.5">
                    <button
                      type="button"
                      onClick={() => voteRedditPost(post.id, 1)}
                      aria-label={`Upvote ${post.title}`}
                      className={`rounded-lg p-1 hover:bg-slate-100 dark:hover:bg-slate-800 ${
                        post.userVote === 1 ? 'text-orange-600' : 'text-slate-400'
                      }`}
                    >
                      <ArrowBigUp className="h-5 w-5" />
                    </button>
                    <span className="font-mono text-xs font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                      {post.score}
                    </span>
                    <button
                      type="button"
                      onClick={() => voteRedditPost(post.id, -1)}
                      aria-label={`Downvote ${post.title}`}
                      className={`rounded-lg p-1 hover:bg-slate-100 dark:hover:bg-slate-800 ${
                        post.userVote === -1 ? 'text-indigo-600' : 'text-slate-400'
                      }`}
                    >
                      <ArrowBigDown className="h-5 w-5" />
                    </button>
                  </div>

                  {/* Content Column */}
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        {post.channel}
                      </span>{' '}
                      · Posted by {post.author} ·{' '}
                      {new Date(post.createdAt).toLocaleDateString()}
                    </p>
                    <h3 className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-white">
                      {post.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                      {post.body}
                    </p>

                    {post.imageRef && (
                      <div className="mt-3 max-h-96 overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
                        <MediaImage
                          srcRef={post.imageRef}
                          alt={post.title}
                          className="max-h-96 w-full object-contain bg-slate-950"
                        />
                      </div>
                    )}

                    <div className="mt-3 flex items-center gap-4 border-t border-slate-100 pt-2.5 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:text-slate-400">
                      <button
                        type="button"
                        onClick={() => toggleExpand(post.id)}
                        className="inline-flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-white"
                      >
                        <MessageSquare className="h-4 w-4" />
                        <span className="tabular-nums">
                          {totalComments} Comments
                        </span>
                      </button>
                    </div>

                    {isExpanded && (
                      <div className="mt-4 border-t border-slate-100 pt-4 dark:border-slate-800">
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            const draft = (commentDrafts[post.id] || '').trim();
                            if (!draft) return;
                            addRedditComment(post.id, draft);
                            setCommentDrafts((prev) => ({
                              ...prev,
                              [post.id]: '',
                            }));
                          }}
                          className="flex gap-2"
                        >
                          <input
                            type="text"
                            value={commentDrafts[post.id] || ''}
                            onChange={(e) =>
                              setCommentDrafts((prev) => ({
                                ...prev,
                                [post.id]: e.target.value,
                              }))
                            }
                            placeholder={`Comment as ${readerHandle}...`}
                            className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                          />
                          <button
                            type="submit"
                            className="rounded-xl px-4 py-2 text-xs font-bold accent-bg"
                          >
                            Comment
                          </button>
                        </form>

                        {post.comments.map((c) => (
                          <CommentNode
                            key={c.id}
                            comment={c}
                            postId={post.id}
                            onVote={voteRedditComment}
                            onReply={addRedditComment}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      ) : (
        /* Live Reddit Chat Channels */
        <div className="grid gap-5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:grid-cols-12">
          <div className="space-y-1 border-b border-slate-200 pb-4 dark:border-slate-800 lg:col-span-3 lg:border-b-0 lg:border-r lg:pb-0 lg:pr-4">
            <p className="mb-2 text-xs font-bold text-slate-500 dark:text-slate-400">
              Chat Rooms
            </p>
            {REDDIT_CHANNELS.map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => setChatChannel(ch)}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold ${
                  chatChannel === ch
                    ? 'accent-soft-bg'
                    : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <span>{ch}</span>
                <span className="font-mono tabular-nums">
                  {liveChatMessages.filter((m) => m.channel === ch).length}
                </span>
              </button>
            ))}
          </div>

          <div className="flex flex-col lg:col-span-9 min-h-[420px]">
            <div className="border-b border-slate-200 pb-3 dark:border-slate-800">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                {chatChannel} Live Chat
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Instant chat — no verification needed.
              </p>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto py-4 max-h-96">
              {visibleLiveChat.length === 0 ? (
                <p className="py-10 text-center text-xs text-slate-500">
                  No messages in {chatChannel} yet. Say hello!
                </p>
              ) : (
                visibleLiveChat.map((msg) => (
                  <div
                    key={msg.id}
                    className="rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-950"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold accent-text">
                        {msg.author}
                      </span>
                      <span className="text-[11px] text-slate-400 tabular-nums">
                        {new Date(msg.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-slate-800 dark:text-slate-200">
                      {msg.text}
                    </p>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleSendChat} className="mt-3 flex gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
              <input
                type="text"
                value={chatDraft}
                onChange={(e) => setChatDraft(e.target.value)}
                placeholder={`Send message to ${chatChannel} as ${readerHandle}...`}
                className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold accent-bg"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Send</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
