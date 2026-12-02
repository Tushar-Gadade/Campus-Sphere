import { Component } from 'react'
import { AlertTriangle, RotateCcw } from 'lucide-react'

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, errorMessage: '' }
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected rendering error occurred.',
    }
  }

  componentDidCatch(error, info) {
    console.error('[ErrorBoundary]', error, info)
  }

  handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' })
    window.location.href = '/'
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className='flex min-h-screen items-center justify-center bg-[var(--background)] p-6 text-[var(--foreground)]'>
          <div className='w-full max-w-md rounded-xl border border-[var(--border)] bg-[var(--card)] p-8 text-center shadow-sm'>
            <div className='mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-500/10 text-[var(--destructive)]'>
              <AlertTriangle className='h-6 w-6' />
            </div>
            <h2 className='text-xl font-bold'>Something went wrong</h2>
            <p className='mt-2 text-sm text-[var(--muted-foreground)]'>{this.state.errorMessage}</p>
            <button
              type='button'
              onClick={this.handleReset}
              className='mt-6 inline-flex items-center gap-2 rounded-lg bg-[var(--primary)] px-4 py-2.5 text-sm font-medium text-white hover:opacity-90'
            >
              <RotateCcw className='h-4 w-4' />
              Reload CampusSphere
            </button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
