'use client'

import {useEffect, useMemo, useState} from 'react'
import {useClient, useWorkspace} from 'sanity'

import {buildHubAttention, countUnpublishedSections} from '../lib/hubDashboard'
import {studioHubQuery} from '../lib/studioHubQuery'
import {StudioHubView} from './StudioHubView'

const REFRESH_MS = 60_000

export function StudioHub() {
  const client = useClient({apiVersion: '2024-01-01'})
  const {basePath} = useWorkspace()
  const [revision, setRevision] = useState(0)
  const [data, setData] = useState(null)
  const [stats, setStats] = useState(null)
  const [statsFailed, setStatsFailed] = useState(false)
  const [authToken, setAuthToken] = useState(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const sub = client.observeAuth().subscribe((auth) => {
      setAuthToken(auth?.token ?? null)
    })
    return () => sub.unsubscribe()
  }, [client])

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
    const interval = window.setInterval(load, REFRESH_MS)
    return () => {
      controller.abort()
      window.clearInterval(interval)
    }
  }, [client, revision])

  useEffect(() => {
    if (!authToken) {
      setStats(null)
      setStatsFailed(false)
      return undefined
    }
    const controller = new AbortController()
    async function loadStats() {
      try {
        const res = await fetch('/api/studio/hub-stats', {
          headers: {Authorization: `Bearer ${authToken}`},
          signal: controller.signal,
        })
        if (controller.signal.aborted) return
        if (!res.ok) {
          setStatsFailed(true)
          return
        }
        const body = await res.json()
        setStats(body)
        setStatsFailed(false)
      } catch {
        if (!controller.signal.aborted) setStatsFailed(true)
      }
    }
    void loadStats()
    const interval = window.setInterval(loadStats, REFRESH_MS)
    return () => {
      controller.abort()
      window.clearInterval(interval)
    }
  }, [authToken, revision])

  const refresh = () => {
    setFailed(false)
    setStatsFailed(false)
    setRevision((value) => value + 1)
  }

  const attention = useMemo(() => buildHubAttention(data), [data])
  const unpublishedCount = useMemo(
    () => countUnpublishedSections(data?.drafts),
    [data],
  )

  return (
    <StudioHubView
      basePath={basePath}
      book={data?.book}
      stats={stats}
      statsFailed={statsFailed}
      unpublishedCount={unpublishedCount}
      attention={attention}
      loading={!data && !failed}
      failed={failed}
      onRetry={refresh}
    />
  )
}