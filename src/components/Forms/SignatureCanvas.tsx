import React, { useRef, useCallback, useEffect, useImperativeHandle, forwardRef } from "react"

type Point = { x: number; y: number }
type Stroke = Point[]

export type StrokeData = Point[][]

export type SignatureCanvasHandle = {
  clear: () => void
  isEmpty: () => boolean
  toDataURL: (width?: number, height?: number) => string
  toData: () => StrokeData
}

const EXPORT_WIDTH = 1200
const EXPORT_HEIGHT = 400
const LINE_WIDTH = 2
const LINE_COLOR = "#000"

type Props = {
  onStrokeEnd?: () => void
  initialData?: StrokeData
}

const SignatureCanvas = forwardRef<SignatureCanvasHandle, Props>(
  ({ onStrokeEnd, initialData }, ref) => {
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const strokesRef = useRef<Stroke[]>([])
    const currentStrokeRef = useRef<Point[]>([])
    const isDrawingRef = useRef(false)
    const dprRef = useRef(window.devicePixelRatio || 1)

    const setupCanvas = useCallback(() => {
      const canvas = canvasRef.current
      if (!canvas) return
      const ctx = canvas.getContext("2d")
      if (!ctx) return
      const rect = canvas.getBoundingClientRect()
      const dpr = window.devicePixelRatio || 1
      dprRef.current = dpr
      canvas.width = rect.width * dpr
      canvas.height = rect.height * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.strokeStyle = LINE_COLOR
      ctx.lineWidth = LINE_WIDTH
      ctx.lineCap = "round"
      ctx.lineJoin = "round"
    }, [])

    const drawAllStrokes = useCallback((ctx: CanvasRenderingContext2D, w: number, h: number, strokes: Stroke[]) => {
      for (const stroke of strokes) {
        if (stroke.length < 2) continue
        ctx.beginPath()
        ctx.moveTo(stroke[0].x * w, stroke[0].y * h)
        for (let i = 1; i < stroke.length; i++) {
          ctx.lineTo(stroke[i].x * w, stroke[i].y * h)
        }
        ctx.stroke()
      }
    }, [])

    const redraw = useCallback(() => {
      const canvas = canvasRef.current
      if (!canvas) return
      const ctx = canvas.getContext("2d")
      if (!ctx) return
      setupCanvas()
      const rect = canvas.getBoundingClientRect()
      ctx.clearRect(0, 0, rect.width, rect.height)
      drawAllStrokes(ctx, rect.width, rect.height, strokesRef.current)
    }, [setupCanvas, drawAllStrokes])

    // Load initial data and set up resize observer
    useEffect(() => {
      const canvas = canvasRef.current
      if (!canvas) return
      if (initialData && initialData.length > 0) {
        strokesRef.current = initialData.map(stroke => [...stroke])
      }
      setupCanvas()
      redraw()
      const observer = new ResizeObserver(() => redraw())
      observer.observe(canvas)
      return () => observer.disconnect()
    }, [setupCanvas, redraw])

    useImperativeHandle(ref, () => ({
      clear() {
        strokesRef.current = []
        currentStrokeRef.current = []
        redraw()
      },
      isEmpty() {
        return strokesRef.current.length === 0
      },
      toData() {
        return strokesRef.current.map(stroke => [...stroke])
      },
      toDataURL(width = EXPORT_WIDTH, height = EXPORT_HEIGHT) {
        const offscreen = document.createElement("canvas")
        offscreen.width = width
        offscreen.height = height
        const ctx = offscreen.getContext("2d")!
        ctx.fillStyle = "#fff"
        ctx.fillRect(0, 0, width, height)
        ctx.strokeStyle = LINE_COLOR
        ctx.lineWidth = LINE_WIDTH * (width / 600)
        ctx.lineCap = "round"
        ctx.lineJoin = "round"
        drawAllStrokes(ctx, width, height, strokesRef.current)
        return offscreen.toDataURL()
      },
    }), [redraw, drawAllStrokes])

    const getPoint = useCallback((e: React.PointerEvent): Point => {
      const canvas = canvasRef.current!
      const rect = canvas.getBoundingClientRect()
      return {
        x: (e.clientX - rect.left) / rect.width,
        y: (e.clientY - rect.top) / rect.height,
      }
    }, [])

    const handlePointerDown = useCallback((e: React.PointerEvent) => {
      e.preventDefault()
      isDrawingRef.current = true
      currentStrokeRef.current = [getPoint(e)]
      canvasRef.current?.setPointerCapture(e.pointerId)
    }, [getPoint])

    const handlePointerMove = useCallback((e: React.PointerEvent) => {
      if (!isDrawingRef.current) return
      const canvas = canvasRef.current
      if (!canvas) return
      const ctx = canvas.getContext("2d")
      if (!ctx) return

      const point = getPoint(e)
      const prev = currentStrokeRef.current[currentStrokeRef.current.length - 1]
      currentStrokeRef.current.push(point)

      // Draw just the new segment (incremental, fast)
      const rect = canvas.getBoundingClientRect()
      ctx.beginPath()
      ctx.moveTo(prev.x * rect.width, prev.y * rect.height)
      ctx.lineTo(point.x * rect.width, point.y * rect.height)
      ctx.stroke()
    }, [getPoint])

    const handlePointerUp = useCallback(() => {
      if (!isDrawingRef.current) return
      isDrawingRef.current = false
      if (currentStrokeRef.current.length > 1) {
        strokesRef.current.push([...currentStrokeRef.current])
      }
      currentStrokeRef.current = []
      onStrokeEnd?.()
    }, [onStrokeEnd])

    return (
      <canvas
        ref={canvasRef}
        className="w-full h-full cursor-crosshair bg-white"
        style={{ touchAction: "none" }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      />
    )
  }
)

export default SignatureCanvas
