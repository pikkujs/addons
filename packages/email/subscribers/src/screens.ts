import { definePlugin } from '@pikku/core/addon'

export default definePlugin({
  title: 'subscribers__title',
  screens: [
    {
      path: '/subscribers',
      title: 'subscribers_broadcasts__title',
      scope: 'project',
      needsApp: true,
      nav: { area: 'project', icon: 'send', order: 100 },
      scopes: ['subscribers:manage'],
      component: () => import('./screens/Broadcasts.js'),
    },
  ],
})
