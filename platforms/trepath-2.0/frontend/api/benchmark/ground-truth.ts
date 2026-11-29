import { BENCHMARK_GROUND_TRUTH } from '../../src/benchmarkGroundTruth.js'

export async function GET() {
  return Response.json(BENCHMARK_GROUND_TRUTH, {
    status: 200,
    headers: { 'Cache-Control': 'public, max-age=300' }
  })
}
