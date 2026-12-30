import { useState } from 'react'

// The catalog does not exist yet: the only film is media/films/1.mp4.
const videoUrl = '/api/films/1/video'

export function App() {
  const [failed, setFailed] = useState(false)

  return (
    <main>
      <h1>MoviePlus</h1>
      {failed ? (
        <p role="alert">
          Impossible de lire le film. Vérifiez que le fichier media/films/1.mp4 existe et qu’il est
          au format H.264 + AAC.
        </p>
      ) : (
        <video
          src={videoUrl}
          controls
          playsInline
          preload="metadata"
          aria-label="Film"
          onError={() => setFailed(true)}
        />
      )}
    </main>
  )
}
