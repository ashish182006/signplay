import { createContext, useContext, useEffect, useState } from 'react'
import { loadModel } from '../lib/tfModel'

const ModelContext = createContext(null)

// Loaded once at the app root (not per-page) so switching tabs away from and
// back to Practice doesn't re-fetch/re-initialize the model every time.
export function ModelProvider({ children }) {
  const [state, setState] = useState({ modelState: null, loading: true, error: null })

  useEffect(() => {
    let cancelled = false
    loadModel()
      .then((modelState) => {
        if (!cancelled) setState({ modelState, loading: false, error: null })
      })
      .catch((error) => {
        if (!cancelled) setState({ modelState: null, loading: false, error })
      })
    return () => {
      cancelled = true
    }
  }, [])

  return <ModelContext.Provider value={state}>{children}</ModelContext.Provider>
}

export function useModel() {
  const ctx = useContext(ModelContext)
  if (!ctx) throw new Error('useModel must be used within ModelProvider')
  return ctx
}
