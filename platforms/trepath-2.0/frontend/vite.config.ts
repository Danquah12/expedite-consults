import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'react-vendor', test: /node_modules[\\/](react|react-dom)[\\/]/, priority: 30 },
            { name: 'icons', test: /node_modules[\\/]lucide-react[\\/]/, priority: 25 },
            { name: 'benchmark-json', test: /(externalBenchmarkResults|javaBenchmarkResults|javaBaselineResults|wavsepBenchmarkResults|realWorldJavaEval|multiLangEvalResults|groundTruthResults)\.json$/, priority: 20 },
            { name: 'pdf-engine', test: /src[\\/](pdfReportBuilder|reportExporters|capabilityMatrix|riskEngine222|canonicalFindings)/, priority: 15 }
          ]
        }
      }
    }
  }
})
