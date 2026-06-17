import { useRef, useState } from 'react'

interface Props {
  onFile: (file: File) => void
  fileName: string | null
  error: string | null
}

export function Uploader({ onFile, fileName, error }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) onFile(file)
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) onFile(file)
  }

  return (
    <div
      className={`uploader ${dragging ? 'dragging' : ''}`}
      onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
    >
      <input ref={inputRef} type="file" accept=".mid,.midi" onChange={handleChange} className="hidden" />
      {fileName ? (
        <span className="file-name">{fileName}</span>
      ) : (
        <span className="upload-hint">DROP .MID FILE<br />OR CLICK TO BROWSE</span>
      )}
      {error && <span className="upload-error">{error}</span>}
    </div>
  )
}
