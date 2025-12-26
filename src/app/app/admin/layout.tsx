'use client';

import { AdminGuard } from '@/components/auth/AdminGuard';
import { useUser } from '@/firebase';
import Link from 'next/link';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = useUser();

  // This is a temporary measure for the very first admin.
  // Once the first admin exists, this should be removed and permissions
  // should be managed through the tools page by that admin.
  const isFirstUser = process.env.NODE_ENV === 'development';


  if (isFirstUser && user) {
     // In development, the first user can access the tools page to self-promote.
     // In production, this path is protected by AdminGuard.
    const currentPath = typeof window !== 'undefined' ? window.location.pathname : '';
    if (currentPath.endsWith('/admin/tools')) {
        return <>{children}</>;
    }
  }

  return <AdminGuard>{children}</AdminGuard>;
}
