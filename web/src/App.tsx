import { useEffect, useState } from 'react'

type ServerStatus = 'loading' | 'ok' | 'error'

const statusLabels: Record<ServerStatus, string> = {
  loading: 'Connexion au serveur…',
  ok: 'Le serveur est prêt.',
  error: 'Le serveur ne répond pas.',
}

export function App() {
  const [status, setStatus] = useState<ServerStatus>('loading')

  useEffect(() => {
    fetch('/api/health')
      .then((response) => setStatus(response.ok ? 'ok' : 'error'))
      .catch(() => setStatus('error'))
  }, [])

  return (
    <main>
      <h1>MoviePlus</h1>
      <p role="status">{statusLabels[status]}</p>
    </main>
  )
}
