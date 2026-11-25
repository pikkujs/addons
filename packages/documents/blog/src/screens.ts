import { definePlugin } from '@pikku/core/addon'

export default definePlugin({
  title: 'blog__title',
  screens: [
    {
      path: '/blog',
      title: 'blog_posts__title',
      scope: 'project',
      nav: { area: 'project', icon: 'newspaper', order: 120 },
      scopes: ['blog:manage'],
      component: () => import('./screens/Posts.js'),
    },
    {
      path: '/blog/edit/:postId',
      title: 'blog_editor__title',
      scope: 'project',
      scopes: ['blog:manage'],
      component: () => import('./screens/PostEditor.js'),
    },
    {
      path: '/blog/comments',
      title: 'blog_comments__title',
      scope: 'project',
      nav: { area: 'project', icon: 'message-square', order: 121 },
      scopes: ['blog:manage'],
      component: () => import('./screens/Comments.js'),
    },
  ],
})
