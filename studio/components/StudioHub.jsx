'use client'

import {useEffect, useMemo, useState} from 'react'
import {useClient, useWorkspace} from 'sanity'

import {studioHubQuery} from '../lib/studioHubQuery'
import {StudioHubView, buildHubAttention} from './StudioHubView'

export function StudioHub() {
  const client = useClient({apiVersion: '2024-01-01'})
  const {basePath} = useWorkspace()
  const [revision, setRevision] = useState(0)
  const [data, setData] = useState(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      try {
        const fresh = client.withConfig({useCdn: false})
        const hub = await fresh.fetch(studioHubQuery, {}, {
          signal: controller.signal,
          perspective: 'drafts',
        })
        if (!controller.signal.aborted) {
          setData(hub)
          setFailed(false)
        }
      } catch {
        if (!controller.signal.aborted) setFailed(true)
      }
    }
    void load()
    return () => controller.abort()
  }, [client, revision])

  const refresh = () => {
    setFailed(false)
    setRevision((value) => value + 1)
  }

  const attention = useMemo(() => buildHubAttention(data), [data])

  return (
    <StudioHubView
      basePath={basePath}
      attention={attention}
      loading={!data && !failed}
      failed={failed}
      onRetry={refresh}
    />
  )
}