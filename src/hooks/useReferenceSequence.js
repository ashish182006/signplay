import { useEffect, useState } from 'react'
import { loadReferenceSequence } from '../lib/referenceStore'
import { slugify } from '../lib/wordLookup'

/** word: a WORDS display word. Returns { sequence: Float32Array[] | null, loading }. */
export function useReferenceSequence(word) {
  const [state, setState] = useState({ sequence: null, loading: true })

  useEffect(() => {
    let cancelled = false
    setState({ sequence: null, loading: true })
    loadReferenceSequence(slugify(word)).then((sequence) => {
      if (!cancelled) setState({ sequence, loading: false })
    })
    return () => {
      cancelled = true
    }
  }, [word])

  return state
}
