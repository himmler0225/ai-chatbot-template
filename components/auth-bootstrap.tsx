'use client';

import { useLayoutEffect } from 'react';
import { initAuthStore } from '@/stores/authStore';

export function AuthBootstrap() {
  useLayoutEffect(() => {
    initAuthStore();
  }, []);

  return null;
}
