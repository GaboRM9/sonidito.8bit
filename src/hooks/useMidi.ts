import { useState, useCallback } from 'react'
import { parseMidi, type ParsedSong } from '../lib/midiParser'

export function useMidi() {
  const [song, setSong] = useState<ParsedSong | null>(null)
  const [fileName, setFileName] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const loadFile = useCallback(async (file: File) => {
    setError(null)
    try {
      const buffer = await file.arrayBuffer()
      const parsed = parseMidi(buffer)
      setSong(parsed)
      setFileName(file.name)
    } catch (e) {
      setError('Failed to parse MIDI file. Make sure it is a valid .mid file.')
      setSong(null)
    }
  }, [])

  return { song, fileName, error, loadFile }
}
