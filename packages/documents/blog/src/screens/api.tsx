/*
 * Every call the screens make, in one place. They go through the host's Pikku
 * client, so they reach the backend that client points at, as the addon wired
 * there under the name `blog`.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { usePikkuRPC } from '@pikku/react'
import type { z } from 'zod'
import type { CommentOutput, ListAllCommentsInput, ListAllCommentsOutput } from '../lib/comment.schemas.js'
import type {
  CreatePostInput,
  ListAllPostsInput,
  ListAllPostsOutput,
  PostOutput,
  PublishPostInput,
  UpdatePostInput,
} from '../lib/post.schemas.js'

export type Post = z.infer<typeof PostOutput>
export type PostList = z.infer<typeof ListAllPostsOutput>
export type ListedPost = PostList['posts'][number]
export type PostStatus = Post['status']
export type Comment = z.infer<typeof CommentOutput>
export type CommentList = z.infer<typeof ListAllCommentsOutput>
export type CommentStatus = Comment['status']

interface Calls {
  listAllPosts: [z.input<typeof ListAllPostsInput>, PostList]
  getPost: [{ id: string }, Post]
  createPost: [z.input<typeof CreatePostInput>, Post]
  updatePost: [z.input<typeof UpdatePostInput>, Post]
  publishPost: [z.input<typeof PublishPostInput>, Post]
  unpublishPost: [{ id: string }, Post]
  deletePost: [{ id: string }, { deleted: boolean }]
  listAllComments: [z.input<typeof ListAllCommentsInput>, CommentList]
  approveComment: [{ id: string }, Comment]
  rejectComment: [{ id: string }, Comment]
  deleteComment: [{ id: string }, { deleted: boolean }]
}

export type Call = <Name extends keyof Calls>(name: Name, data: Calls[Name][0]) => Promise<Calls[Name][1]>

export const useBlog = (): Call => {
  const rpc = usePikkuRPC<{ invoke: (name: string, data: unknown) => Promise<unknown> }>()
  return useCallback(<Name extends keyof Calls>(name: Name, data: Calls[Name][0]) => rpc.invoke(`blog:${name}`, data) as Promise<Calls[Name][1]>, [rpc])
}

export const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error))

/**
 * Loads on mount and whenever `key` changes. An answer to an older request is
 * dropped, so switching filters quickly cannot show the wrong list.
 */
export const useLoad = <Result,>(key: string, load: () => Promise<Result>) => {
  const [state, setState] = useState<{ key: string; data?: Result; error?: string }>({ key })
  const latest = useRef(0)
  const loader = useRef(load)
  loader.current = load
  const reload = useCallback(async () => {
    const request = ++latest.current
    try {
      const data = await loader.current()
      if (request === latest.current) setState({ key, data })
    } catch (error) {
      if (request === latest.current) setState({ key, error: messageOf(error) })
    }
  }, [key])
  useEffect(() => {
    void reload()
  }, [reload])
  return useMemo(() => ({ ...(state.key === key ? state : { key }), reload }), [state, key, reload])
}

/** Runs one change at a time, keeping its error for the screen to show. */
export const useAction = () => {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const run = useCallback(async (action: () => Promise<unknown>) => {
    setBusy(true)
    setError(undefined)
    try {
      await action()
      return true
    } catch (caught) {
      setError(messageOf(caught))
      return false
    } finally {
      setBusy(false)
    }
  }, [])
  return { busy, error, run }
}
