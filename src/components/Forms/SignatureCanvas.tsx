import React, { useRef, useCallback, useEffect, useImperativeHandle, forwardRef } from "react"

type Point = { x: number; y: number; p: number }
type Stroke = Point[]

export type StrokeData = Point[][]

export type SignatureCanvasHandle = {
  clear: () => void
  isEmpty: () => boolean
  toSVG: () => string
  toData: () => StrokeData
}

const EXPORT_WIDTH = 1200
const EXPORT_HEIGHT = 400
const MIN_WIDTH = 0.8
const MAX_WIDTH = 3.5
const LINE_COLOR = "#000"
const SMOOTHING = 0.4

function getLineWidth(pressure: number): number {
  return MIN_WIDTH + pressure * (MAX_WIDTH - MIN_WIDTH)
}

function velocityToPressure(prev: Point, curr: Point): number {
  const dx = curr.x - prev.x
  const dy = curr.y - prev.y
  const distance = Math.sqrt(dx * dx + dy * dy)
  // Small distance = slow = high pressure, large distance = fast = low pressure
  return Math.max(0.15, Math.min(1, 1 - distance * 8))
}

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
    const smoothPressureRef = useRef(0.5)

    const setupCanvas = useCallback(() => {
      const canvas = canvasRef.current
      if (!canvas) return
      const ctx = canvas.getContext("2d")
      if (!ctx) return
      const rect = canvas.getBoundingClientRect()
      const dpr = window.devicePixelRatio || 1
      canvas.width = rect.width * dpr
      canvas.height = rect.height * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }, [])

    const drawSegment = useCallback((
      ctx: CanvasRenderingContext2D,
      from: Point,
      to: Point,
      w: number,
      h: number,
      scale: number,
    ) => {
      const width = getLineWidth(to.p) * scale
      ctx.strokeStyle = LINE_COLOR
      ctx.lineWidth = width
      ctx.lineCap = "round"
      ctx.lineJoin = "round"
      ctx.beginPath()
      ctx.moveTo(from.x * w, from.y * h)
      ctx.lineTo(to.x * w, to.y * h)
      ctx.stroke()
    }, [])

    const drawDot = useCallback((
      ctx: CanvasRenderingContext2D,
      point: Point,
      w: number,
      h: number,
      scale: number,
    ) => {
      const radius = getLineWidth(point.p) * scale
      ctx.fillStyle = LINE_COLOR
      ctx.beginPath()
      ctx.arc(point.x * w, point.y * h, radius, 0, Math.PI * 2)
      ctx.fill()
    }, [])

    const drawAllStrokes = useCallback((
      ctx: CanvasRenderingContext2D,
      w: number,
      h: number,
      strokes: Stroke[],
      scale: number,
    ) => {
      for (const stroke of strokes) {
        if (stroke.length === 0) continue
        if (stroke.length === 1) {
          drawDot(ctx, stroke[0], w, h, scale)
          continue
        }
        for (let i = 1; i < stroke.length; i++) {
          drawSegment(ctx, stroke[i - 1], stroke[i], w, h, scale)
        }
      }
    }, [drawSegment, drawDot])

    const redraw = useCallback(() => {
      const canvas = canvasRef.current
      if (!canvas) return
      const ctx = canvas.getContext("2d")
      if (!ctx) return
      setupCanvas()
      const rect = canvas.getBoundingClientRect()
      ctx.clearRect(0, 0, rect.width, rect.height)
      drawAllStrokes(ctx, rect.width, rect.height, strokesRef.current, 1)
    }, [setupCanvas, drawAllStrokes])

    // Load initial data and set up resize observer
    useEffect(() => {
      const canvas = canvasRef.current
      if (!canvas) return
      if (initialData && initialData.length > 0) {
        strokesRef.current = initialData.map(stroke => stroke.map(p => ({ ...p })))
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
        return strokesRef.current.map(stroke => stroke.map(p => ({ ...p })))
      },
      toSVG() {
        const w = EXPORT_WIDTH
        const h = EXPORT_HEIGHT
        const scale = w / 600
        const elements: string[] = []

        for (const stroke of strokesRef.current) {
          if (stroke.length === 0) continue
          if (stroke.length === 1) {
            const pt = stroke[0]
            const r = getLineWidth(pt.p) * scale
            elements.push(`<circle cx="${(pt.x * w).toFixed(2)}" cy="${(pt.y * h).toFixed(2)}" r="${r.toFixed(2)}" fill="${LINE_COLOR}"/>`)
            continue
          }
          for (let i = 1; i < stroke.length; i++) {
            const from = stroke[i - 1]
            const to = stroke[i]
            const sw = getLineWidth(to.p) * scale
            elements.push(`<line x1="${(from.x * w).toFixed(2)}" y1="${(from.y * h).toFixed(2)}" x2="${(to.x * w).toFixed(2)}" y2="${(to.y * h).toFixed(2)}" stroke="${LINE_COLOR}" stroke-width="${sw.toFixed(2)}" stroke-linecap="round"/>`)
          }
        }

        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="white"/>${elements.join("")}</svg>`
      },
    }), [redraw])

    const getPoint = useCallback((e: React.PointerEvent, prev?: Point): Point => {
      const canvas = canvasRef.current!
      const rect = canvas.getBoundingClientRect()
      const x = (e.clientX - rect.left) / rect.width
      const y = (e.clientY - rect.top) / rect.height

      // Use real pressure from stylus, otherwise simulate from velocity
      let pressure: number
      const hasRealPressure = e.pointerType === "pen" && e.pressure > 0 && e.pressure < 1
      if (hasRealPressure) {
        pressure = e.pressure
      } else if (prev) {
        pressure = velocityToPressure(prev, { x, y, p: 0 })
      } else {
        pressure = 0.5
      }

      // Smooth pressure to avoid abrupt width changes
      smoothPressureRef.current = smoothPressureRef.current * SMOOTHING + pressure * (1 - SMOOTHING)

      return { x, y, p: smoothPressureRef.current }
    }, [])

    const handlePointerDown = useCallback((e: React.PointerEvent) => {
      e.preventDefault()
      isDrawingRef.current = true
      smoothPressureRef.current = 0.5
      const point = getPoint(e)
      currentStrokeRef.current = [point]
      canvasRef.current?.setPointerCapture(e.pointerId)
    }, [getPoint])

    const handlePointerMove = useCallback((e: React.PointerEvent) => {
      if (!isDrawingRef.current) return
      const canvas = canvasRef.current
      if (!canvas) return
      const ctx = canvas.getContext("2d")
      if (!ctx) return

      const prev = currentStrokeRef.current[currentStrokeRef.current.length - 1]
      const point = getPoint(e, prev)
      currentStrokeRef.current.push(point)

      // Draw just the new segment (incremental)
      const rect = canvas.getBoundingClientRect()
      drawSegment(ctx, prev, point, rect.width, rect.height, 1)
    }, [getPoint, drawSegment])

    const handlePointerUp = useCallback(() => {
      if (!isDrawingRef.current) return
      isDrawingRef.current = false
      if (currentStrokeRef.current.length > 0) {
        // Draw dot for single-click points
        if (currentStrokeRef.current.length === 1) {
          const canvas = canvasRef.current
          const ctx = canvas?.getContext("2d")
          if (canvas && ctx) {
            const rect = canvas.getBoundingClientRect()
            drawDot(ctx, currentStrokeRef.current[0], rect.width, rect.height, 1)
          }
        }
        strokesRef.current.push(currentStrokeRef.current.map(p => ({ ...p })))
      }
      currentStrokeRef.current = []
      onStrokeEnd?.()
    }, [onStrokeEnd, drawDot])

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
