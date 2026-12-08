import cors from 'cors'
import express, {
  type ErrorRequestHandler,
  type Request,
  type Response,
} from 'express'
import { calculateSummary, parseSummaryRequest } from './summary.js'

const app = express()
const port = Number(process.env.PORT ?? 3001)
const clientOrigin = process.env.CLIENT_ORIGIN ?? 'http://127.0.0.1:5173'

app.use(cors({ origin: clientOrigin }))
app.use(express.json({ limit: '100kb' }))

app.get('/api/health', (_request: Request, response: Response) => {
  response.json({ status: 'ok', service: 'movie-catalog-api' })
})

app.post('/api/summary', (request: Request, response: Response) => {
  const parsed = parseSummaryRequest(request.body)
  if ('error' in parsed) {
    response.status(400).json({ error: parsed.error })
    return
  }

  response.json(calculateSummary(parsed.items))
})

app.use('/api', (_request: Request, response: Response) => {
  response.status(404).json({ error: 'Маршрут API не найден.' })
})

const handleErrors: ErrorRequestHandler = (error, _request, response, _next) => {
  if (
    typeof error === 'object' &&
    error !== null &&
    'type' in error &&
    error.type === 'entity.parse.failed'
  ) {
    response.status(400).json({ error: 'Тело запроса должно содержать корректный JSON.' })
    return
  }

  if (
    typeof error === 'object' &&
    error !== null &&
    'type' in error &&
    error.type === 'entity.too.large'
  ) {
    response.status(413).json({ error: 'Размер запроса превышает допустимый предел.' })
    return
  }

  response.status(500).json({ error: 'Внутренняя ошибка API.' })
}

app.use(handleErrors)

app.listen(port, () => {
  console.log(`Movie Catalog API listening on http://localhost:${port}`)
})
