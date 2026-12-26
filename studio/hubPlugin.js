import {DashboardIcon} from '@sanity/icons/Dashboard'
import {definePlugin} from 'sanity'
import {route} from 'sanity/router'

import {StudioHub} from './components/StudioHub'

const hubRouter = route.create('/hub')

export const hubPlugin = definePlugin({
  name: 'jasiahpowers/hub',
  tools: (prev) => {
    const hub = {
      name: 'hub',
      title: 'Hub',
      icon: DashboardIcon,
      component: StudioHub,
      router: hubRouter,
    }
    const rest = prev.filter((tool) => tool.name !== 'hub')
    return [hub, ...rest]
  },
})