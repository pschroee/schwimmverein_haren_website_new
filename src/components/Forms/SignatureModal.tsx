import { useRef, useEffect, useState } from "react"
import SignatureCanvas, { type SignatureCanvasHandle, type StrokeData } from "./SignatureCanvas"

type Props = {
  isOpen: boolean
  onClose: () => void
  onConfirm: (dataUrl: string, strokes: StrokeData) => void
  title: string
  initialData?: StrokeData
}

function SignatureModal({ isOpen, onClose, onConfirm, title, initialData }: Props) {
  const padRef = useRef<SignatureCanvasHandle>(null)
  const [hasStrokes, setHasStrokes] = useState(false)

  useEffect(() => {
    if (!isOpen) return
    setHasStrokes(!!initialData && initialData.length > 0)
    // Lock body scroll — fixes mobile browsers where fixed modals shift when page is scrolled
    const scrollY = window.scrollY
    document.body.style.position = "fixed"
    document.body.style.top = `-${scrollY}px`
    document.body.style.left = "0"
    document.body.style.right = "0"
    return () => {
      document.body.style.position = ""
      document.body.style.top = ""
      document.body.style.left = ""
      document.body.style.right = ""
      window.scrollTo(0, scrollY)
    }
  }, [isOpen, initialData])

  function handleClear() {
    padRef.current?.clear()
    setHasStrokes(false)
  }

  function handleConfirm() {
    if (!padRef.current) return
    if (padRef.current.isEmpty()) {
      onConfirm("", [])
    } else {
      onConfirm(padRef.current.toDataURL(), padRef.current.toData())
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl flex flex-col">
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="text-lg font-bold">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-4">
          <p className="text-sm text-gray-500 mb-3">{title}</p>
          <div className="border border-black rounded" style={{ aspectRatio: "3 / 1" }}>
            <SignatureCanvas
              ref={padRef}
              initialData={initialData}
              onStrokeEnd={() => setHasStrokes(true)}
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:justify-between p-4 border-t gap-3">
          <button
            type="button"
            onClick={handleClear}
            disabled={!hasStrokes}
            className="text-gray-700 bg-gray-200 hover:bg-gray-300 focus:outline-none focus:ring-4 focus:ring-gray-300 font-medium rounded-lg text-sm px-5 py-2.5 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-gray-200"
          >
            Zurücksetzen
          </button>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-none text-gray-700 bg-gray-200 hover:bg-gray-300 focus:outline-none focus:ring-4 focus:ring-gray-300 font-medium rounded-lg text-sm px-5 py-2.5"
            >
              Abbrechen
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className="flex-1 sm:flex-none text-white bg-blue-700 hover:bg-blue-800 focus:outline-none focus:ring-4 focus:ring-blue-300 font-medium rounded-lg text-sm px-5 py-2.5"
            >
              Übernehmen
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default SignatureModal
