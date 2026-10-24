'use client'
import { useState, useEffect } from 'react'
import type { PostcodeResult } from './usePostcodeLookup'

export interface MileageResult {
  rawOneWay: number
  returnRounded: number
}

export function useMileageCalc(
  origin: PostcodeResult | null,
  destination: PostcodeResult | null
) {
  const [mileage, setMileage]   = useState<MileageResult | null>(null)
  const [loading, setLoading]   = useState(false)

  useEffect(() => {
    if (!origin || !destination) {
      setMileage(null)
      setLoading(false)
      return
    }
    // A figure for the previous route must never outlive a change of inputs, and a slow
    // response for an old route must never land after the inputs have changed again.
    let cancelled = false
    setMileage(null)
    setLoading(true)
    const url = `/api/mileage?olat=${origin.lat}&olng=${origin.lng}&dlat=${destination.lat}&dlng=${destination.lng}`
    fetch(url)
      .then(r => r.json())
      .then(data => {
        if (cancelled) return
        // Error responses ({ error: ... }) are not a mileage figure
        const ok = data && typeof data.rawOneWay === 'number' && typeof data.returnRounded === 'number'
        setMileage(ok ? data : null)
      })
      .catch(() => { if (!cancelled) setMileage(null) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [origin?.lat, origin?.lng, destination?.lat, destination?.lng])

  // Never report a figure for inputs that are no longer there (e.g. a cleared postcode)
  return { mileage: origin && destination ? mileage : null, loading }
}
