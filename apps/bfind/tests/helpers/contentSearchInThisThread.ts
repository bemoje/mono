import type { ContentSearchThread } from '../../src/actions/search/content/ThreadedContentSearch'
import { MessageChannel } from 'node:worker_threads'
import { serveContentSearch } from '../../src/actions/search/content/serveContentSearch'

/**
 * A thread of the search that is none: the search is served in this thread, through a channel as the one to a
 * thread, so what is sent is copied as it is to one. For a test, where the script of the process is not bfind.
 */
export function contentSearchInThisThread(): ContentSearchThread {
  const { port1: asking, port2: serving } = new MessageChannel()
  serveContentSearch(serving)
  // A test that leaves a search open ends all the same
  asking.unref()
  serving.unref()
  return {
    postMessage: (request) => {
      return asking.postMessage(request)
    },
    on: (event, listener) => {
      return asking.on(event, listener)
    },
    terminate: () => {
      asking.close()
      serving.close()
    },
  }
}
