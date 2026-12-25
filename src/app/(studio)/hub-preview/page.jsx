'use client'

import {ThemeProvider, studioTheme} from '@sanity/ui'

import {StudioHubView} from '../../../../studio/components/StudioHubView'

export default function HubPreviewPage() {
  if (process.env.NODE_ENV === 'production') {
    return null
  }

  return (
    <ThemeProvider theme={studioTheme}>
      <div style={{minHeight: '100vh', background: 'var(--card-bg-color)'}}>
        <StudioHubView
          basePath="/studio"
          attention={[]}
          loading={false}
          failed={false}
          previewMode
        />
      </div>
    </ThemeProvider>
  )
}