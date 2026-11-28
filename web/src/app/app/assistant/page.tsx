'use client'
import { Navigate } from '@/lib/router-compat'

// Recall AI now lives on Home (/app). Old links and bookmarks to /app/assistant land there.
export default function Page() {
  return <Navigate to="/app" replace />
}
