/*
 * @Author: shen
 * @Date: 2025-07-17 10:11:59
 * @LastEditors: shen
 * @LastEditTime: 2026-12-02 00:00:00
 * @Description:
 */
import { createRouter, createWebHistory } from 'vue-router'

import ComponentHomeView from '../views/ComponentHomeView.vue'
import NotFoundView from '../views/NotFoundView.vue'
import { createComponentRoutes, firstComponentPath } from './componentRoutes'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      redirect: firstComponentPath,
    },
    {
      path: '/components',
      name: 'components',
      component: ComponentHomeView,
    },
    ...createComponentRoutes(),
    {
      path: '/table-level-state',
      name: 'TableLevelState',
      component: () => import('../views/TableLevelState.vue'),
    },
    {
      path: '/table-default-state',
      name: 'TableDefaultState',
      component: () => import('../views/TableDefaultState.vue'),
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: NotFoundView,
    },
  ],
})

export default router
