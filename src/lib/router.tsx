import { useEffect, useState, type AnchorHTMLAttributes, type ReactNode } from 'react'

/**
 * Minimal hash router so the prototype runs on any static host.
 * When moving to production on Vercel this maps 1:1 to react-router paths
 * (`/`, `/products/:id`, `/employee/*`, `/admin/*`).
 */
export function currentPath() {
  const h = window.location.hash.replace(/^#/, '')
  return h.startsWith('/') ? h : '/'
}

export function navigate(to: string) {
  if (currentPath() === to) return
  window.location.hash = to
}

export function useRoute() {
  const [path, setPath] = useState(currentPath)
  useEffect(() => {
    const on = () => {
      const next = currentPath()
      setPath((prev) => {
        // New page: start at the top. Section links on the landing page use buttons, not hashes.
        if (prev.split('?')[0] !== next.split('?')[0]) window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
        return next
      })
    }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  const [pathname, query = ''] = path.split('?')
  return { path: pathname, segments: pathname.split('/').filter(Boolean), query: new URLSearchParams(query) }
}

export function Link({ to, children, ...rest }: { to: string; children: ReactNode } & AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a href={`#${to}`} {...rest}>
      {children}
    </a>
  )
}
